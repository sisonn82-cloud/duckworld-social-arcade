// Emergency service shutdown: backend stays offline unless explicitly reopened.
if (process.env.DUCK_SERVICE_STATUS !== "online") {
  console.info("Duck services are closed. Backend did not start.");
  process.exit(0);
}

import Fastify, { type FastifyRequest } from "fastify";
import rateLimit from "@fastify/rate-limit";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { Pool } from "pg";
import { DUCKDOLS_PACKS, type DuckDolsPackCode } from "./duckdols.js";
import { isDuckDolsSandboxEnabled } from "./duckdols-env.js";

const port = Number(process.env.PORT ?? 8787);
const databaseUrl = process.env.DATABASE_URL;
const jwksUrl = process.env.AUTH_JWKS_URL;
const issuer = process.env.AUTH_ISSUER;
const audience = process.env.AUTH_AUDIENCE;
const duckdolsSandboxEnabled = isDuckDolsSandboxEnabled(process.env);

if (!databaseUrl) throw new Error("DATABASE_URL is required");
if (!jwksUrl || !issuer || !audience) {
  throw new Error("AUTH_JWKS_URL, AUTH_ISSUER and AUTH_AUDIENCE are required");
}

const pool = new Pool({ connectionString: databaseUrl, max: 10, idleTimeoutMillis: 30_000 });
const jwks = createRemoteJWKSet(new URL(jwksUrl));
const app = Fastify({ logger: true, bodyLimit: 64 * 1024, trustProxy: false });

await app.register(rateLimit, { max: 90, timeWindow: "1 minute" });

// All sandbox order operations are unavailable unless explicitly enabled outside production.
app.addHook("preHandler", async (request, reply) => {
  const path = request.url.split("?")[0];
  const isDuckDolsSandboxRoute = path === "/v1/duckdols/orders" ||
    /^\/v1\/duckdols\/orders\/[^/]+\/sandbox-confirm$/.test(path);
  if (isDuckDolsSandboxRoute && !duckdolsSandboxEnabled) {
    return reply.code(404).send({ error: "DuckDols sandbox indisponível neste ambiente" });
  }
});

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
    // ON CONFLICT handles two first-login requests arriving at the same time.
    const created = await client.query<{ id: string; public_id: string; username: string }>(
      `INSERT INTO duck_users(auth_subject, username)
       VALUES($1, $2)
       ON CONFLICT(auth_subject) DO UPDATE SET auth_subject = EXCLUDED.auth_subject
       RETURNING id, public_id, username`,
      [authSubject, "duck_" + crypto.randomUUID().replaceAll("-", "").slice(0, 12)],
    );
    const user = created.rows[0]!;
    await client.query("INSERT INTO duck_wallets(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING", [user.id]);
    await client.query("COMMIT");
    return user;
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
  return { duckdols: result.rows[0]!.balance };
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

    const price = BigInt(pass.rows[0]!.price_duckdols);
    const wallet = await client.query<{ balance: string }>("SELECT balance FROM duck_wallets WHERE user_id = $1 FOR UPDATE", [user.id]);
    const balance = BigInt(wallet.rows[0]?.balance ?? "0");
    if (price < 0n || balance < price) {
      await client.query("ROLLBACK");
      return reply.code(409).send({ error: "Saldo insuficiente" });
    }

    if (price > 0n) {
      await client.query("UPDATE duck_wallets SET balance = balance - $1, updated_at = now() WHERE user_id = $2", [price.toString(), user.id]);
      await client.query(
        "INSERT INTO duck_ledger(user_id, amount, reason, reference_id, idempotency_key) VALUES($1, $2, 'gamepass_purchase', $3, $4)",
        [user.id, (-price).toString(), passId, key],
      );
    }
    await client.query(
      "INSERT INTO duck_entitlements(user_id, gamepass_id) VALUES($1, $2) ON CONFLICT(user_id, gamepass_id) DO NOTHING",
      [user.id, passId],
    );
    await client.query("COMMIT");
    return { ok: true, purchased: true, duckdolsSpent: price.toString() };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});


app.post("/v1/duckdols/orders", { preHandler: authenticate }, async (request, reply) => {
  const body = request.body as { packCode?: unknown } | null;
  const packCode = body?.packCode;
  const key = request.headers["idempotency-key"];
  if (typeof packCode !== "string" || !Object.hasOwn(DUCKDOLS_PACKS, packCode) ||
      typeof key !== "string" || !/^[a-zA-Z0-9_-]{16,80}$/.test(key)) {
    return reply.code(400).send({ error: "Pacote ou chave de idempotência inválidos" });
  }

  const user = await ensureUser(subject(request));
  const amount = DUCKDOLS_PACKS[packCode as DuckDolsPackCode];
  const result = await pool.query(
    `INSERT INTO duckdols_orders(user_id, pack_code, duckdols_amount, idempotency_key)
     VALUES($1, $2, $3, $4)
     ON CONFLICT(user_id, idempotency_key) DO NOTHING
     RETURNING id, pack_code, duckdols_amount, status, created_at`,
    [user.id, packCode, amount.toString(), key],
  );
  if (result.rowCount) return reply.code(201).send({ order: result.rows[0], sandbox: true });

  const previous = await pool.query(
    "SELECT id, pack_code, duckdols_amount, status, created_at FROM duckdols_orders WHERE user_id = $1 AND idempotency_key = $2",
    [user.id, key],
  );
  return { order: previous.rows[0], repeated: true, sandbox: true };
});

app.get("/v1/duckdols/orders", { preHandler: authenticate }, async (request) => {
  const user = await ensureUser(subject(request));
  const result = await pool.query(
    "SELECT id, pack_code, duckdols_amount, status, created_at, credited_at FROM duckdols_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30",
    [user.id],
  );
  return { orders: result.rows, sandbox: true };
});

// This endpoint is a development simulator only. It never contacts a payment provider.
app.post("/v1/duckdols/orders/:orderId/sandbox-confirm", { preHandler: authenticate }, async (request, reply) => {
  if (!duckdolsSandboxEnabled) {
    return reply.code(404).send({ error: "Simulador sandbox desativado" });
  }
  const { orderId } = request.params as { orderId: string };
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
    return reply.code(400).send({ error: "ID de pedido inválido" });
  }
  const user = await ensureUser(subject(request));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const orderResult = await client.query<{
      id: string; duckdols_amount: string; status: string; pack_code: string;
    }>(
      "SELECT id, duckdols_amount, status, pack_code FROM duckdols_orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [orderId, user.id],
    );
    if (!orderResult.rowCount) {
      await client.query("ROLLBACK");
      return reply.code(404).send({ error: "Pedido não encontrado" });
    }
    const order = orderResult.rows[0]!;
    if (order.status === "credited") {
      await client.query("COMMIT");
      return { ok: true, repeated: true, credited: order.duckdols_amount, sandbox: true };
    }
    if (order.status !== "pending") {
      await client.query("ROLLBACK");
      return reply.code(409).send({ error: "Pedido não está pendente" });
    }

    await client.query(
      "UPDATE duck_wallets SET balance = balance + $1, updated_at = now() WHERE user_id = $2",
      [order.duckdols_amount, user.id],
    );
    await client.query(
      "INSERT INTO duck_ledger(user_id, amount, reason, reference_id, idempotency_key) VALUES($1, $2, 'sandbox_pack_credit', $3, $4)",
      [user.id, order.duckdols_amount, order.id, "duckdols_order:" + order.id],
    );
    await client.query(
      "UPDATE duckdols_orders SET status = 'credited', credited_at = now() WHERE id = $1",
      [order.id],
    );
    const wallet = await client.query<{ balance: string }>(
      "SELECT balance FROM duck_wallets WHERE user_id = $1",
      [user.id],
    );
    await client.query("COMMIT");
    return { ok: true, credited: order.duckdols_amount, duckdols: wallet.rows[0]!.balance, sandbox: true };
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
