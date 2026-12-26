import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Gamepad2, MessageCircle, ShieldCheck, Shirt } from "lucide-react";
import { useState } from "react";

import { AvatarStage } from "@/components/site/AvatarStage";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { GAMES } from "@/game/sim/levels";
import { MIN_AGE } from "@/lib/age";
import { SHOWCASE_AVATARS, SHOWCASE_CATALOG, DEFAULT_AVATAR } from "@/lib/avatar";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/jogos" });
  },
  head: () => ({
    meta: [
      { title: "Duck — jogos multiplayer com o seu avatar" },
      { name: "description", content: "Crie sua conta, monte seu avatar e jogue com os amigos em vários jogos multiplayer no Duck." },
      { property: "og:title", content: "Duck — jogos multiplayer com o seu avatar" },
      { property: "og:description", content: "Crie sua conta, monte seu avatar e jogue com os amigos em vários jogos multiplayer no Duck." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Shirt, title: "Avatar do seu jeito", text: "Troque cores do corpo, cabelos, chapéus, rostos, camisetas e calças. Tudo pode ser tirado e trocado." },
  { icon: Gamepad2, title: "Vários jogos", text: "Praça, parkour e pega-pega com até 8 jogadores por sala." },
  { icon: MessageCircle, title: "Chat na sala", text: "Converse com quem está jogando com você." },
  { icon: ShieldCheck, title: "Moderação", text: `Filtro de palavras, denúncias e equipe de moderação. Idade mínima: ${MIN_AGE} anos.` },
];

function Index() {
  const [look, setLook] = useState(0);
  const avatar = SHOWCASE_AVATARS[look % SHOWCASE_AVATARS.length] ?? DEFAULT_AVATAR;
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <section className="bg-hero">
          <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-12 md:grid-cols-2 md:py-20">
            <div>
              <h1 className="text-5xl leading-none font-extrabold sm:text-6xl">
                Monte seu avatar. <span className="text-primary-deep">Jogue com todo mundo.</span>
              </h1>
              <p className="mt-4 max-w-md text-lg text-muted-foreground">
                O Duck é um mundo de jogos multiplayer feitos de blocos. Crie sua conta, vista seu
                boneco e entre na sala.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="brick" size="xl">
                  <Link to="/auth" search={{ modo: "criar" }}>
                    Criar conta grátis
                  </Link>
                </Button>
                <Button asChild variant="outline" size="xl" className="rounded-xl font-display font-bold">
                  <Link to="/auth">Já tenho conta</Link>
                </Button>
              </div>
            </div>
            <div className="studs rounded-3xl border-2 border-border bg-card p-3 shadow-card">
              <AvatarStage avatar={avatar} catalog={SHOWCASE_CATALOG} autoRotate className="h-80 sm:h-96" />
              <Button variant="coin" className="w-full" onClick={() => setLook((n) => n + 1)}>
                Trocar visual
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-3xl font-extrabold">Jogos para escolher</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {GAMES.map((game) => (
              <article key={game.id} className="rounded-3xl border-2 border-border bg-card p-6 shadow-card">
                <p className="font-display text-sm font-bold text-primary-deep">{game.tagline}</p>
                <h3 className="mt-1 text-2xl font-extrabold">{game.name}</h3>
                <p className="mt-2 text-muted-foreground">{game.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-ink-gradient text-ink-foreground">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon className="size-8 text-primary-glow" aria-hidden="true" />
                <h3 className="mt-3 text-xl font-bold">{title}</h3>
                <p className="mt-1 text-ink-foreground/80">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground">
        <p>© Duck. Boneco baseado em “Lego figure”, de Dirk.z (CC BY 4.0). Céu: Poly Haven (CC0).</p>
      </footer>
    </div>
  );
}
