import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { CLIENT_DOWNLOAD_URL } from "@/lib/shop";

export const Route = createFileRoute("/baixar")({
  head: () => ({
    meta: [
      { title: "Baixar o Duck Player — Duck" },
      { name: "description", content: "Os jogos do Duck rodam no Duck Player, o programa para Windows." },
      { property: "og:title", content: "Baixar o Duck Player — Duck" },
      { property: "og:description", content: "Os jogos do Duck rodam no Duck Player, o programa para Windows." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DownloadPage,
});

function DownloadPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-4xl font-extrabold">Duck Player para Windows</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Os jogos do Duck não rodam no site: eles abrem no Duck Player. Aqui no site você cuida da
          conta, do avatar e da loja.
        </p>
        {CLIENT_DOWNLOAD_URL ? (
          <Button asChild variant="brick" size="xl" className="mt-8">
            <a href={CLIENT_DOWNLOAD_URL}>
              <Download /> Baixar para Windows
            </a>
          </Button>
        ) : (
          <p className="mt-8 rounded-2xl border-2 border-border bg-card p-4 font-semibold">
            O Duck Player ainda está sendo preparado e fica disponível aqui em breve.
          </p>
        )}
      </main>
    </div>
  );
}
