import Fastify, { type FastifyRequest } from "fastify";
import rateLimit from "@fastify/rate-limit";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { Pool } from "pg";

const port = Number(process.env.PORT ?? 8787);
const databaseUrl = process.env.DATABASE_URL;
const jwksUrl = process.env.AUTH_JWKS_URL;
const issuer = process.env.AUTH_ISSUER;
const audience = process.env.AUTH_AUDIENCE;

if (!databaseUrl) throw new Error("DATABASE_URL is required");
if (!jwksUrl || !issuer || !audience) {
  throw new Error("AUTH_JWKS_URL, AUTH_ISSUER and AUTH_AUDIENCE are required");
}

const pool = new Pool({ connectionString: databaseUrl, max: 10, idleTimeoutMillis: 30_000 });
const jwks = createRemoteJWKSet(new URL(jwksUrl));
const app = Fastify({ logger: true, bodyLimit: 64 * 1024, trustProxy: false });

await app.register(rateLimit, { max: 90, timeWindow: "1 minute" });

type AuthRequest = FastifyRequest & { auth?: JWTPayload };

async function authenticate(request: FastifyRequest): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw Object.assign(new Error("Autenticação necessária"), { statusCode: 401 });
  }
  const token = header.slice(7);
  if (token.length > 8192) throw Object.assign(new Error("Token inválido"), { statusCode: 401 });
  try {
    const verified = await jwtVerify(token, jwks, { issuer, audience });
    (request as AuthRequest).auth = verified.payload;
  } catch {
    throw Object.assign(new Error("Sessão inválida ou expirada"), { statusCode: 401 });
  }
}

function subject(request: FastifyRequest): string {
  const value = (request as AuthRequest).auth?.sub;
  if (!value || value.length > 255) throw Object.assign(new Error("Identidade inválida"), { statusCode: 401 });
  return value;
}

async function ensureUser(authSubject: string) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query<{ id: string; public_id: string; username: string }>(
      "SELECT id, public_id, username FROM duck_users WHERE auth_subject = $1 FOR UPDATE",
      [authSubject],
    );
    if (found.rowCount) {
      await client.query("INSERT INTO duck_wallets(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING", [found.rows[0]!.id]);
      await client.query("COMMIT");
      return found.rows[0]!;
    }
    const base = "duck";
    const created = await client.query<{ id: string; public_id: string; username: string }>(
      "INSERT INTO duck_users(auth_subject, username) VALUES($1, $2) RETURNING id, public_id, username",
      [authSubject, base + "_" + crypto.randomUUID().replaceAll("-", "").slice(0, 12)],
    );
    await client.query("INSERT INTO duck_wallets(user_id) VALUES($1)", [created.rows[0]!.id]);
    await client.query("COMMIT");
    return created.rows[0]!;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

app.get("/health", async () => ({ ok: true, service: "duck-backend", version: "0.1.0" }));

app.get("/v1/me", { preHandler: authenticate }, async (request) => {
  const user = await ensureUser(subject(request));
  return { publicId: user.public_id, username: user.username };
});

app.get("/v1/me/wallet", { preHandler: authenticate }, async (request, reply) => {
  const user = await ensureUser(subject(request));
  const result = await pool.query<{ balance: string }>(
    "SELECT balance FROM duck_wallets WHERE user_id = $1",
    [user.id],
  );
  if (!result.rowCount) return reply.code(404).send({ error: "Carteira não encontrada" });
  return { duckdols: Number(result.rows[0]!.balance) };
});

app.get("/v1/me/ledger", { preHandler: authenticate }, async (request) => {
  const user = await ensureUser(subject(request));
  const result = await pool.query(
    "SELECT id, amount, reason, reference_id, created_at FROM duck_ledger WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    [user.id],
  );
  return { entries: result.rows };
});

app.get("/v1/games/:gameId/gamepasses", { preHandler: authenticate }, async (request) => {
  const { gameId } = request.params as { gameId: string };
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(gameId)) {
    throw Object.assign(new Error("ID de jogo inválido"), { statusCode: 400 });
  }
  const result = await pool.query(
    "SELECT id, name, price_duckdols FROM duck_gamepasses WHERE game_id = $1 AND status = 'published' ORDER BY created_at ASC LIMIT 100",
    [gameId],
  );
  return { gamepasses: result.rows };
});

app.post("/v1/gamepasses/:passId/purchase", { preHandler: authenticate }, async (request, reply) => {
  const { passId } = request.params as { passId: string };
  const key = request.headers["idempotency-key"];
  if (!/^[0-9a-f-]{36}$/i.test(passId) || typeof key !== "string" || !/^[a-zA-Z0-9_-]{16,80}$/.test(key)) {
    return reply.code(400).send({ error: "Informe um passe e uma chave de idempotência válidos" });
  }

  const user = await ensureUser(subject(request));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const previous = await client.query(
      "SELECT id, amount, reason, reference_id FROM duck_ledger WHERE user_id = $1 AND idempotency_key = $2",
      [user.id, key],
    );
    if (previous.rowCount) {
      await client.query("COMMIT");
      return { ok: true, repeated: true, transaction: previous.rows[0] };
    }

    const pass = await client.query<{ id: string; owner_user_id: string; price_duckdols: string }>(
      "SELECT id, owner_user_id, price_duckdols FROM duck_gamepasses WHERE id = $1 AND status = 'published' FOR UPDATE",
      [passId],
    );
    if (!pass.rowCount) {
      await client.query("ROLLBACK");
      return reply.code(404).send({ error: "Gamepass não encontrado" });
    }
    if (pass.rows[0]!.owner_user_id === user.id) {
      await client.query("ROLLBACK");
      return reply.code(400).send({ error: "Não é possível comprar seu próprio Gamepass" });
    }

    const existing = await client.query("SELECT id FROM duck_entitlements WHERE user_id = $1 AND gamepass_id = $2", [user.id, passId]);
    if (existing.rowCount) {
      await client.query("COMMIT");
      return { ok: true, alreadyOwned: true };
    }

    const price = Number(pass.rows[0]!.price_duckdols);
    const wallet = await client.query<{ balance: string }>("SELECT balance FROM duck_wallets WHERE user_id = $1 FOR UPDATE", [user.id]);
    const balance = Number(wallet.rows[0]?.balance ?? 0);
    if (!Number.isSafeInteger(price) || price < 0 || balance < price) {
      await client.query("ROLLBACK");
      return reply.code(409).send({ error: "Saldo insuficiente" });
    }

    if (price > 0) {
      await client.query("UPDATE duck_wallets SET balance = balance - $1, updated_at = now() WHERE user_id = $2", [price, user.id]);
      await client.query(
        "INSERT INTO duck_ledger(user_id, amount, reason, reference_id, idempotency_key) VALUES($1, $2, 'gamepass_purchase', $3, $4)",
        [user.id, -price, passId, key],
      );
    }
    await client.query(
      "INSERT INTO duck_entitlements(user_id, gamepass_id) VALUES($1, $2) ON CONFLICT(user_id, gamepass_id) DO NOTHING",
      [user.id, passId],
    );
    await client.query("COMMIT");
    return { ok: true, purchased: true, duckdolsSpent: price };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.get("/v1/payments/status", async () => ({
  enabled: false,
  mode: "disabled",
  message: "Compras com dinheiro real estão desativadas. Nenhum pagamento pode ser criado ou confirmado por esta API.",
}));

app.setErrorHandler((error, _request, reply) => {
  const normalized = error instanceof Error ? error : new Error(String(error));
  const statusCode =
    "statusCode" in normalized && typeof normalized.statusCode === "number"
      ? normalized.statusCode
      : 500;
  if (statusCode >= 500) app.log.error(normalized);
  return reply.code(statusCode).send({ error: statusCode >= 500 ? "Erro interno" : normalized.message });
});

app.addHook("onClose", async () => { await pool.end(); });

try {
  await app.listen({ port, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
