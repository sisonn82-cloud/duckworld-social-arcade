import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignOut } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { checkAge, MIN_AGE, USERNAME_PATTERN } from "@/lib/age";
import { friendlyError } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/bem-vindo")({
  beforeLoad: ({ context }) => {
    if (context.me.onboarded) throw redirect({ to: "/jogos" });
  },
  head: () => ({ meta: [{ title: "Bem-vindo ao Duck" }, { name: "robots", content: "noindex" }] }),
  component: WelcomePage,
});

function WelcomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const [username, setUsername] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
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
    setBusy(true);
    const { error: rpcError } = await supabase.rpc("complete_onboarding", {
      _username: cleanName,
      _birth_date: birthDate,
    });
    if (rpcError) {
      setBusy(false);
      setError(friendlyError(rpcError.message));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    await navigate({ to: "/jogos" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-hero px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border-2 border-border bg-card p-8 shadow-card">
        <h1 className="text-3xl font-extrabold">Falta pouco!</h1>
        <p className="mt-1 text-muted-foreground">Escolha como você vai se chamar no Duck.</p>
        <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor="username">Nome de usuário</Label>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} placeholder="pato_veloz" required />
            <p className="text-xs text-muted-foreground">Não use seu nome verdadeiro.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="birth">Data de nascimento</Label>
            <Input id="birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
            <p className="text-xs text-muted-foreground">Idade mínima: {MIN_AGE} anos.</p>
          </div>
          {error ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="brick" size="xl" disabled={busy}>
            Começar a jogar
          </Button>
          <Button type="button" variant="ghost" onClick={signOut}>
            Sair
          </Button>
        </form>
      </div>
    </main>
  );
}
