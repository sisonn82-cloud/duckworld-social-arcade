import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import logo from "@/assets/duck-logo.png.asset.json";
import { ProviderButtons } from "@/components/site/ProviderButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { checkAge, MIN_AGE, USERNAME_PATTERN } from "@/lib/age";
import { friendlyError } from "@/lib/session";

type Mode = "entrar" | "criar" | "esqueci";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { modo?: "criar" } =>
    s["modo"] === "criar" ? { modo: "criar" } : {},
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/jogos" });
  },
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Duck" },
      { name: "description", content: "Entre no Duck ou crie sua conta para montar seu avatar e jogar." },
      { property: "og:title", content: "Entrar ou criar conta — Duck" },
      { property: "og:description", content: "Entre no Duck ou crie sua conta para montar seu avatar e jogar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.modo === "criar" ? "criar" : "entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{ email: string; kind: "confirm" | "reset" } | null>(null);
  const [busy, setBusy] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (mode === "esqueci") {
      setBusy(true);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (resetError) setError(friendlyError(resetError.message));
      else setSentTo({ email: cleanEmail, kind: "reset" });
      return;
    }
    if (mode === "entrar") {
      setBusy(true);
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      setBusy(false);
      if (signInError) setError(friendlyError(signInError.message));
      else await navigate({ to: "/jogos" });
      return;
    }
    const cleanName = username.trim();
    if (!USERNAME_PATTERN.test(cleanName)) {
      setError("Use de 3 a 20 letras, números ou _ no nome de usuário.");
      return;
    }
    const age = checkAge(birthDate, new Date());
    if (age === "invalid") {
      setError("Informe uma data de nascimento válida.");
      return;
    }
    if (age === "too_young") {
      setError(`A idade mínima para jogar no Duck é ${MIN_AGE} anos.`);
      return;
    }
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    const { data: free } = await supabase.rpc("username_available", { _username: cleanName });
    if (free === false) {
      setBusy(false);
      setError("Esse nome de usuário já está em uso.");
      return;
    }
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { username: cleanName, birth_date: birthDate },
      },
    });
    setBusy(false);
    if (signUpError) {
      setError(friendlyError(signUpError.message));
      return;
    }
    if (data.session) await navigate({ to: "/jogos" });
    else setSentTo({ email: cleanEmail, kind: "confirm" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-hero px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border-2 border-border bg-card p-6 shadow-card sm:p-8">
        <Link to="/" className="mx-auto mb-4 block w-fit" aria-label="Duck — início">
          <img src={logo.url} alt="Duck" width={1024} height={320} className="h-14 w-auto" />
        </Link>

        {sentTo ? (
          <div className="text-center">
            <MailCheck className="mx-auto size-12 text-primary-deep" aria-hidden="true" />
            <h1 className="mt-3 text-2xl font-extrabold">Confira seu e-mail</h1>
            <p className="mt-2 text-muted-foreground">
              {sentTo.kind === "confirm"
                ? `Enviamos um link de confirmação para ${sentTo.email}. Clique nele para ativar sua conta e depois entre.`
                : `Se existir uma conta com ${sentTo.email}, enviamos um link para criar uma nova senha.`}
            </p>
            <Button
              variant="brick"
              className="mt-6 w-full"
              onClick={() => {
                setSentTo(null);
                switchMode("entrar");
              }}
            >
              Ir para o login
            </Button>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-extrabold">
              {mode === "entrar" ? "Entrar no Duck" : mode === "criar" ? "Criar conta" : "Esqueci minha senha"}
            </h1>
            {mode !== "esqueci" ? (
              <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "entrar"}
                  onClick={() => switchMode("entrar")}
                  className="rounded-lg py-2 font-display font-bold aria-selected:bg-card aria-selected:shadow-sm"
                >
                  Entrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "criar"}
                  onClick={() => switchMode("criar")}
                  className="rounded-lg py-2 font-display font-bold aria-selected:bg-card aria-selected:shadow-sm"
                >
                  Criar conta
                </button>
              </div>
            ) : null}

            <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
              {mode === "criar" ? (
                <>
                  <div className="grid gap-1.5">
                    <Label htmlFor="username">Nome de usuário</Label>
                    <Input
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      maxLength={20}
                      placeholder="pato_veloz"
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Não use seu nome verdadeiro. De 3 a 20 letras, números ou _.
                    </p>
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="birth">Data de nascimento</Label>
                    <Input
                      id="birth"
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Idade mínima: {MIN_AGE} anos. Crianças devem criar a conta com um responsável.
                    </p>
                  </div>
                </>
              ) : null}
              <div className="grid gap-1.5">
                <Label htmlFor="email">E-mail{mode === "criar" ? " (seu ou de um responsável)" : ""}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              {mode !== "esqueci" ? (
                <div className="grid gap-1.5">
                  <Label htmlFor="password">Senha</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === "criar" ? "new-password" : "current-password"}
                    required
                  />
                </div>
              ) : null}
              {error ? (
                <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" variant="brick" size="xl" disabled={busy}>
                {mode === "entrar" ? "Entrar" : mode === "criar" ? "Criar minha conta" : "Enviar link"}
              </Button>
            </form>

            {mode === "entrar" ? (
              <button
                type="button"
                onClick={() => switchMode("esqueci")}
                className="mt-3 w-full text-center text-sm font-semibold text-primary-deep underline-offset-4 hover:underline"
              >
                Esqueci minha senha
              </button>
            ) : null}
            {mode === "esqueci" ? (
              <button
                type="button"
                onClick={() => switchMode("entrar")}
                className="mt-3 w-full text-center text-sm font-semibold text-primary-deep underline-offset-4 hover:underline"
              >
                Voltar para o login
              </button>
            ) : (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  ou
                  <span className="h-px flex-1 bg-border" />
                </div>
                <ProviderButtons />
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
