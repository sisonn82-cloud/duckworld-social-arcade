import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/_site/documentacao")({
  head: () => ({ meta: [{ title: "Documentação e Lua — Duck" }] }),
  component: DocumentationPage,
});

function DocumentationPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <p className="font-display font-bold text-primary-deep">Central de criação</p>
      <h1 className="text-4xl font-extrabold">Documentação Duck</h1>
      <p className="mt-2 text-muted-foreground">Aprenda a criar jogos, usar a Toolbox, personalizar roupas e preparar Gamepasses.</p>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Lua no Duck</h2>
        <p className="mt-2">O Duck Studio está em desenvolvimento. Os exemplos abaixo são material de aprendizagem e ainda não executam no servidor de jogos do Duck.</p>
        <h3 className="mt-5 text-lg font-bold">Variáveis e mensagens</h3>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100"><code>{'local nomeDoJogo = "Minha aventura"\nprint("Bem-vindo ao " .. nomeDoJogo)'}</code></pre>
        <h3 className="mt-5 text-lg font-bold">Funções</h3>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100"><code>{'local function cumprimentar(nome)\n  print("Olá, " .. nome .. "!")\nend\n\ncumprimentar("Jogador")'}</code></pre>
        <h3 className="mt-5 text-lg font-bold">Repetição</h3>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100"><code>{'for numero = 1, 5 do\n  print("Etapa " .. numero)\nend'}</code></pre>
      </section>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Toolbox</h2>
        <p className="mt-2">A Toolbox reúne objetos e recursos que podem ser adicionados à cena: blocos, plataformas, pontos de início, itens decorativos e modelos aprovados. Confira a licença e a origem de cada recurso antes de publicar.</p>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>Arraste ou selecione um objeto para adicioná-lo à cena.</li>
          <li>Use as propriedades para ajustar nome, posição, tamanho e aparência.</li>
          <li>Teste o mapa antes de enviar uma versão para revisão.</li>
        </ul>
      </section>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Modelo de roupa e importação PNG</h2>
        <p className="mt-2">Use o modelo de roupa disponibilizado futuramente pelo Duck Studio como guia. Pinte apenas as áreas indicadas, mantenha o fundo transparente e exporte em PNG. Não use imagens de terceiros sem permissão.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-muted p-4">
            <h3 className="font-bold">Camiseta</h3>
            <div className="mx-auto mt-3 flex h-32 w-32 items-center justify-center rounded-xl border-2 border-dashed border-border text-center text-sm">Modelo de camiseta<br/>PNG transparente</div>
          </div>
          <div className="rounded-2xl bg-muted p-4">
            <h3 className="font-bold">Calça</h3>
            <div className="mx-auto mt-3 flex h-32 w-32 items-center justify-center rounded-xl border-2 border-dashed border-border text-center text-sm">Modelo de calça<br/>PNG transparente</div>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">A importação e a validação de PNG ainda precisam ser conectadas ao servidor de itens. Esta página não envia nem publica imagens.</p>
      </section>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Gamepasses</h2>
        <p className="mt-2">Gamepasses representam benefícios opcionais de um jogo, como uma área especial ou um item cosmético. O criador deverá informar o que o passe oferece, o preço em DuckDols e as regras de uso.</p>
        <p className="mt-2 text-sm text-muted-foreground">A venda e a entrega precisam ser confirmadas pelo servidor. Nunca confie apenas no preço enviado pelo navegador. Compras com dinheiro real permanecem desativadas até existir um provedor seguro e supervisão do responsável.</p>
      </section>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Publicação e jogos jogáveis</h2>
        <p className="mt-2">O fluxo planejado é: criar projeto, salvar rascunho, testar em ambiente isolado, enviar para revisão e publicar. A execução de jogos enviados por usuários exige isolamento, limites de recursos, moderação e validação no servidor. A publicação ainda não está ativa.</p>
      </section>
    </main>
  );
}
