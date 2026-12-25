import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/session";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Nova senha — Duck" },
      { name: "description", content: "Crie uma nova senha para a sua conta Duck." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [isRecovery, setIsRecovery] = useState(() => window.location.hash.includes("type=recovery"));
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) setIsRecovery(true);
    });
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(friendlyError(updateError.message));
      return;
    }
    toast.success("Senha alterada!");
    await navigate({ to: "/jogos" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-hero px-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-border bg-card p-8 shadow-card">
        <h1 className="text-2xl font-extrabold">Criar nova senha</h1>
        {isRecovery ? (
          <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="new-password">Nova senha</Label>
              <Input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" variant="brick" size="xl" disabled={busy}>
              Salvar senha
            </Button>
          </form>
        ) : (
          <p className="mt-3 text-muted-foreground">
            Este link não é válido ou já expirou.{" "}
            <Link to="/auth" className="font-semibold text-primary-deep underline">
              Peça um novo link
            </Link>
            .
          </p>
        )}
      </div>
    </main>
  );
}
