import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Shield, Fingerprint, Hammer } from "lucide-react";

import logo from "@/assets/duck-logo.png.asset.json";
import { DuckdolAmount } from "@/components/site/Duckdol";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";

const navLink =
  "rounded-lg px-3 py-2 font-display text-base font-bold text-foreground/80 transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground";

export function SiteHeader() {
  const { data: me } = useQuery(meQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b-2 border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="shrink-0" aria-label="Duck — início">
          <img src={logo.url} alt="Duck" width={1024} height={320} className="h-10 w-auto" />
        </Link>
        <nav className="hidden min-w-0 flex-1 items-center gap-1 md:flex" aria-label="Principal">
          <Link to="/jogos" className={navLink}>
            Jogos
          </Link>
          <Link to="/studio" className={navLink}><Hammer className="mr-1 inline size-4" aria-hidden="true" />Studio</Link>
        <Link to="/documentacao" className={navLink}>Documentação</Link>
        <Link to="/avatar" className={navLink}>
            Avatar
          </Link>
          <Link to="/loja" className={navLink}>
            Loja
          </Link>
          <Link to="/identidade" className={navLink}>
            <Fingerprint className="mr-1 inline size-4" aria-hidden="true" />
            Meu ID
          </Link>
          {me?.username ? <Link to="/perfil/$username" params={{ username: me.username }} className={navLink}>Meu perfil</Link> : null}
          <Link to="/baixar" className={navLink}>
            Baixar
          </Link>
          {me?.isStaff ? (
            <Link to="/moderacao" className={navLink}>
              <Shield className="mr-1 inline size-4" aria-hidden="true" />
              Moderação
            </Link>
          ) : null}
          {me?.isAdmin ? (
            <>
              <Link to="/admin" className={navLink}>Admin</Link>
              <Link to="/recebimentos" className={navLink}>Recebimentos</Link>
            </>
          ) : null}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {me ? (
            <>
              <Link
                to="/loja"
                className="rounded-full border-2 border-border bg-background px-3 py-1 text-sm"
                aria-label={`Saldo: ${me.balance} duckdol`}
              >
                <DuckdolAmount amount={me.balance} />
              </Link>
              <span className="hidden max-w-32 truncate font-display font-bold sm:inline">
                {me.username}
              </span>
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair">
                <LogOut />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="font-display text-base font-bold">
                <Link to="/auth">Entrar</Link>
              </Button>
              <Button asChild variant="brick">
                <Link to="/auth" search={{ modo: "criar" }}>
                  Criar conta
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-border px-3 py-1 md:hidden"
        aria-label="Principal (celular)"
      >
        <Link to="/jogos" className={navLink}>
          Jogos
        </Link>
        <Link to="/avatar" className={navLink}>
          Avatar
        </Link>
        <Link to="/loja" className={navLink}>
          Loja
        </Link>
        <Link to="/identidade" className={navLink}>
          Meu ID
        </Link>
        {me?.username ? <Link to="/perfil/$username" params={{ username: me.username }} className={navLink}>Meu perfil</Link> : null}
        <Link to="/baixar" className={navLink}>
          Baixar
        </Link>
        {me?.isStaff ? (
          <Link to="/moderacao" className={navLink}>
            Moderação
          </Link>
        ) : null}
        {me?.isAdmin ? (
          <>
            <Link to="/admin" className={navLink}>Admin</Link>
            <Link to="/recebimentos" className={navLink}>Recebimentos</Link>
          </>
        ) : null}
      </nav>
    </header>
  );
}
