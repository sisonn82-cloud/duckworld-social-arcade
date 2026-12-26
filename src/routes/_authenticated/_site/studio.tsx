import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type Part = { id: number; name: string; color: string };

const TOOLBOX = [
  { name: "Bloco", color: "#2f7de1" },
  { name: "Bloco de grama", color: "#2fae3a" },
  { name: "Bloco de ouro", color: "#f6c21c" },
  { name: "Trampolim", color: "#e85d35" },
  { name: "Árvore", color: "#27834a" },
];

export const Route = createFileRoute("/_authenticated/_site/studio")({
  head: () => ({ meta: [{ title: "Duck Studio — Duck" }, { name: "description", content: "Crie seus próprios jogos no Duck Studio." }] }),
  component: StudioPage,
});

function StudioPage() {
  const [title, setTitle] = useState("Meu primeiro jogo");
  const [description, setDescription] = useState("Uma aventura criada no Duck Studio.");
  const [parts, setParts] = useState<Part[]>([]);
  const [assetKind, setAssetKind] = useState<"camiseta" | "calça">("camiseta");
  const [assetColor, setAssetColor] = useState("#2f7de1");
  const [passName, setPassName] = useState("Passe especial");
  const [passDrafts, setPassDrafts] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("duck-studio-draft");
      if (!raw) return;
      const draft = JSON.parse(raw) as { title?: string; description?: string; parts?: Part[]; passDrafts?: string[] };
      if (draft.title) setTitle(draft.title);
      if (draft.description) setDescription(draft.description);
      if (Array.isArray(draft.parts)) setParts(draft.parts);
      if (Array.isArray(draft.passDrafts)) setPassDrafts(draft.passDrafts);
    } catch {
      localStorage.removeItem("duck-studio-draft");
    }
  }, []);

  function saveDraft() {
    localStorage.setItem("duck-studio-draft", JSON.stringify({ title, description, parts, passDrafts }));
    setSaved(true);
    toast.success("Rascunho salvo neste navegador!");
  }

  function addPart(item: (typeof TOOLBOX)[number]) {
    setParts((current) => [...current, { id: Date.now() + current.length, name: item.name, color: item.color }]);
    setSaved(false);
  }

  function exportProject() {
    const data = JSON.stringify({ format: "duck-studio-draft-v1", title, description, parts }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "meu-jogo-duck.json";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Arquivo do projeto exportado!");
  }

  function createPassDraft() {
    const name = passName.trim();
    if (!name) return;
    setPassDrafts((current) => [...current, name]);
    setPassName("");
    toast.success("Rascunho de Gamepass criado.");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display font-bold text-primary-deep">Ferramentas de criação</p>
          <h1 className="text-4xl font-extrabold">Duck Studio</h1>
          <p className="mt-2 text-muted-foreground">Monte uma fase, teste ideias e guarde seu projeto.</p>
        </div>
        <span className="rounded-full border-2 border-border bg-card px-4 py-2 font-bold">BETA · Editor no navegador</span>
      </div>

      <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-3xl border-2 border-border bg-card p-4 shadow-card">
          <label className="block text-sm font-bold" htmlFor="project-title">Nome do jogo</label>
          <input id="project-title" value={title} onChange={(event) => { setTitle(event.target.value); setSaved(false); }} maxLength={50} className="mt-1 w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
          <label className="mt-4 block text-sm font-bold" htmlFor="project-description">Descrição</label>
          <textarea id="project-description" value={description} onChange={(event) => { setDescription(event.target.value); setSaved(false); }} maxLength={240} rows={2} className="mt-1 w-full rounded-xl border-2 border-border bg-background px-3 py-2" />

          <div className="mt-5 rounded-2xl border-2 border-dashed border-border bg-sky-50 p-4 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold">Cena do jogo</h2>
              <span className="text-xs text-muted-foreground">{parts.length} objetos</span>
            </div>
            <div className="mt-4 grid min-h-64 grid-cols-4 content-end gap-2 rounded-xl bg-gradient-to-b from-sky-200 to-emerald-100 p-3 dark:from-slate-800 dark:to-emerald-950">
              {parts.map((part) => (
                <button key={part.id} type="button" title={"Remover " + part.name} onClick={() => setParts((current) => current.filter((item) => item.id !== part.id))} className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-white/70 p-1 text-center text-xs font-bold text-slate-900 shadow" style={{ backgroundColor: part.color }}>
                  <span>▦</span>{part.name}<span className="text-[10px]">remover</span>
                </button>
              ))}
              {parts.length === 0 ? <p className="col-span-4 self-center text-center font-semibold text-slate-700">Escolha objetos na Toolbox para começar sua fase.</p> : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="brick" onClick={saveDraft}>Salvar rascunho</Button>
            <Button variant="outline" onClick={exportProject}>Exportar projeto</Button>
            <Button variant="outline" disabled title="A publicação online será liberada quando o servidor de jogos estiver pronto.">Publicar jogo · em preparação</Button>
          </div>
          {saved ? <p className="mt-2 text-sm font-semibold text-primary-deep">Rascunho salvo neste navegador.</p> : null}
          <p className="mt-3 text-xs text-muted-foreground">O rascunho fica neste navegador. Exportar cria um arquivo JSON. A publicação online e o multiplayer para jogos criados ainda precisam do servidor de projetos.</p>
        </div>

        <aside className="space-y-4">
          <section className="rounded-3xl border-2 border-border bg-card p-4">
            <h2 className="text-xl font-extrabold">Toolbox</h2>
            <p className="mt-1 text-sm text-muted-foreground">Clique para adicionar objetos à cena.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {TOOLBOX.map((item) => (
                <button key={item.name} type="button" onClick={() => addPart(item)} className="rounded-xl border-2 border-border p-3 text-left text-sm font-bold hover:bg-accent">
                  <span className="mb-2 block size-8 rounded-lg border border-black/10" style={{ backgroundColor: item.color }} />
                  {item.name}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border-2 border-border bg-card p-4">
            <h2 className="text-xl font-extrabold">Criar roupa</h2>
            <p className="mt-1 text-sm text-muted-foreground">Faça um rascunho de camiseta ou calça. Criar e experimentar é grátis.</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant={assetKind === "camiseta" ? "brick" : "outline"} onClick={() => setAssetKind("camiseta")}>Camiseta</Button>
              <Button size="sm" variant={assetKind === "calça" ? "brick" : "outline"} onClick={() => setAssetKind("calça")}>Calça</Button>
            </div>
            <label className="mt-3 block text-sm font-bold" htmlFor="clothing-color">Cor</label>
            <input id="clothing-color" type="color" value={assetColor} onChange={(event) => setAssetColor(event.target.value)} className="mt-1 h-10 w-full cursor-pointer rounded-lg" />
            <div className="mt-3 flex justify-center rounded-xl bg-muted p-5">
              <div className={assetKind === "camiseta" ? "h-20 w-24 rounded-xl border-4 border-white shadow" : "h-24 w-16 rounded-b-xl border-4 border-white shadow"} style={{ backgroundColor: assetColor }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">O editor de roupas está em modo de rascunho; envio para o catálogo ainda não está conectado.</p>
          </section>

          <section className="rounded-3xl border-2 border-border bg-card p-4">
            <h2 className="text-xl font-extrabold">Gamepasses</h2>
            <p className="mt-1 text-sm text-muted-foreground">Organize ideias de passes gratuitos para seu jogo.</p>
            <input value={passName} onChange={(event) => setPassName(event.target.value)} maxLength={40} placeholder="Nome do passe" className="mt-3 w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
            <Button className="mt-2 w-full" variant="outline" onClick={createPassDraft}>Criar rascunho grátis</Button>
            {passDrafts.map((name, index) => <p key={name + index} className="mt-2 rounded-lg bg-muted p-2 text-sm font-semibold">{name} · rascunho</p>)}
            <p className="mt-2 text-xs text-muted-foreground">Nenhuma cobrança ou transferência é feita pelo Studio.</p>
          </section>
        </aside>
      </section>
    </main>
  );
}
