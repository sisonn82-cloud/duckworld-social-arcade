# Duck Platform v2 — arquitetura e plano de reformulação

Este documento descreve o destino técnico da reformulação. Não declara funcionalidades como prontas: os itens abaixo são contratos e etapas de implementação.

## Regra fundamental de execução

- O site Duck é apenas catálogo, perfis, loja, documentação e gestão de projetos.
- O site não executa, incorpora ou transmite a cena de um jogo.
- O botão Jogar solicita ao sistema operacional a abertura do Duck Client por protocolo `duck://play/<gameId>`.
- O Duck Client baixa/atualiza os pacotes aprovados e executa o jogo em runtime local próprio.
- Sem Duck Client/runtime instalado, o site mostra instruções de instalação; nunca oferece fallback para jogar no navegador.
- O cliente pode precisar de internet para autenticação, catálogo e sincronização. A execução da cena do jogo ocorre localmente depois de obter o pacote.

## Situação atual observada no repositório

- `electron/main.mjs` cria uma janela Electron e carrega `https://duckworld-social-arcade.lovable.app/jogos`.
- O Electron atual é uma casca para o site; não há evidência, nos arquivos inspecionados, de um runtime local independente de jogos.
- O Studio atual salva rascunhos em localStorage e exporta JSON; publicação, upload real de roupa e Gamepasses ainda não estão conectados.
- O modelo de avatar existente é `AvatarConfig` em `src/lib/avatar.ts`.
- O projeto contém regras Lovable em `AGENTS.md`: alterações de banco devem ser feitas pelo fluxo Lovable, migrations geradas não devem ser editadas manualmente, e segredos ficam em Secrets.

Por isso, não remover a janela/site do Electron nem ativar publicação/compra antes de existir runtime e backend substitutos testados.

## Componentes da versão 2

### 1. Duck Backend

Serviço HTTP pequeno, com PostgreSQL, migrações versionadas, validação de entrada, autenticação por token assinado, autorização por proprietário/papel, rate limit e logs de auditoria.

Domínios:
- identidade: perfil público, ID numérico imutável e sequência alocada no banco;
- avatar: leitura e gravação de `AvatarConfig`, catálogo e referências a assets;
- jogos: projetos, versões, submissão, moderação, publicação e distribuição de pacotes;
- DuckDols: carteira e livro-razão de transações;
- Gamepasses: catálogo, compra com DuckDols e concessão de direitos;
- assets: upload e moderação de PNGs e outros recursos permitidos.

O backend não deve executar scripts de jogos enviados por usuários.

### 2. DuckDols

- Saldo é calculado a partir de um livro-razão no servidor, nunca de um número enviado pelo cliente.
- Cada operação usa chave de idempotência única.
- Débitos e créditos ocorrem em transação atômica no banco.
- Preços e quantidade de DuckDols são definidos no servidor.
- Cliente não pode criar saldo, confirmar pagamento, alterar preço ou conceder Gamepass.
- Compra com dinheiro real permanece desligada por padrão. Só um responsável adulto poderá configurar um provedor de pagamentos e seus segredos no ambiente privado, com consentimento e revisão apropriados. Nenhum dado bancário ou segredo vai para o repositório.

### 3. API de avatar

Contrato inicial:
- `GET /v1/profiles/:publicId/avatar`
- `PUT /v1/me/avatar`
- `GET /v1/avatar/catalog`
- `GET /v1/profiles/:publicId`

O servidor valida cores hexadecimais, slots conhecidos, IDs de catálogo e propriedade dos assets. O cliente recebe apenas dados públicos necessários para renderizar a cabeça e o avatar completo.

### 4. Jogos e publicação

Contrato inicial:
- `POST /v1/games` — cria rascunho do proprietário autenticado;
- `PUT /v1/games/:id` — atualiza rascunho do proprietário;
- `POST /v1/games/:id/versions` — envia uma versão para validação;
- `POST /v1/games/:id/submit` — envia para moderação;
- `GET /v1/games/:id` — metadados e versão aprovada;
- `GET /v1/games/:id/package` — URL temporária do pacote aprovado.

Estados: `draft`, `uploading`, `submitted`, `approved`, `rejected`, `published`, `archived`.

O backend nunca executa o conteúdo enviado. A distribuição deve usar URLs temporárias, limites de tamanho, verificação de hash, antivírus/inspeção de arquivos e moderação.

### 5. Formato de projeto e pacote

Nome proposto: `.duckgame`. É um ZIP com:
- `manifest.json`: versão do formato, ID do jogo, versão, título, runtime mínimo, ponto de entrada, permissões e hashes;
- `project.json`: cenas, objetos, componentes e referências;
- `assets/`: imagens, áudio e modelos aceitos;
- `scripts/`: scripts Lua do projeto.

O manifesto declara permissões explicitamente. Pacotes não podem conter executáveis, DLLs, scripts de instalação ou caminhos que escapem da pasta do jogo. O cliente valida tamanho, hash, caminhos e versão do formato antes de instalar. Scripts Lua rodam em sandbox do runtime com APIs limitadas, sem acesso arbitrário a arquivos, processos, rede ou sistema operacional. A extensão e o esquema ainda precisam de implementação e testes antes de serem considerados compatíveis.

### 6. Roupas PNG

- Upload multipart para endpoint autenticado.
- Aceitar somente PNG verdadeiro (validar assinatura, não apenas extensão/MIME).
- Limitar tamanho, dimensões e quantidade de pixels.
- Remover metadados desnecessários, gerar miniatura e manter o original isolado.
- Estado inicial `pending_review`; não aparece na loja até aprovação.
- O template de roupa precisa ser versionado e documentado para o Studio.

### 7. Gamepasses

- Criador define nome, descrição, ícone e preço em DuckDols no servidor.
- Comprador solicita compra autenticada; backend debita a carteira e concede entitlement na mesma transação.
- Endpoint de verificação: `GET /v1/games/:gameId/entitlements/me`.
- Requisições repetidas não podem cobrar duas vezes.
- Gamepasses não concedem permissões do sistema operacional nem acesso administrativo.

### 8. Duck Client

O Electron atual é somente uma janela que abre o site. Para cumprir a regra de não jogar na web, a reformulação precisa substituir essa dependência por:
- protocolo registrado `duck://` para receber IDs de jogo;
- tela nativa de biblioteca/instalação/atualização;
- runtime local de jogos separado da interface de catálogo;
- diretório isolado por jogo e validação dos pacotes;
- autenticação por fluxo de dispositivo ou sessão segura, sem embutir segredos;
- controles de atualização, logs e recuperação.

O runtime é o maior bloqueio técnico: não basta mudar `loadURL` para dizer que os jogos rodam localmente. É necessário implementar e testar o motor que lê `.duckgame`.

### 9. Duck Studio

- Editor de cenas e objetos, Toolbox e documentação Lua.
- Salvar localmente em `.duckgame`.
- Importar PNG com prévia, template, validação e metadados.
- Criar Gamepasses como rascunhos e enviar para o backend.
- Testar no runtime local do Duck Client, não em uma página web.
- Publicar enviando pacote para moderação; publicação não é automática.

O ZIP do Studio só pode ser produzido depois de configurar o empacotador e executar build/testes Windows. Não marcar um ZIP como compilado sem artefato real.

## Desempenho para notebooks antigos

- Site sem Three.js/R3F e sem canvas de jogo nas rotas comuns.
- Carregar avatares e imagens sob demanda, com miniaturas WebP/AVIF e dimensões responsivas.
- Paginar listas e limitar resultados.
- Dividir bundles por rota e carregar editor apenas quando solicitado.
- Evitar animações contínuas e efeitos pesados.
- O runtime local terá configurações gráficas baixas, limite de FPS e qualidade ajustável.
- Medir Core Web Vitals e uso de memória em hardware modesto antes de publicar.

## Ordem de implementação

1. Criar e testar o backend em ambiente de desenvolvimento, com banco e migrações aprovadas.
2. Definir e implementar o formato `.duckgame` e testes de validação.
3. Criar runtime local mínimo e integração `duck://`.
4. Reformular Duck Client para biblioteca + runtime, sem fallback web.
5. Reformular Studio para salvar/importar/testar/publicar pacotes.
6. Ligar avatares, uploads PNG e Gamepasses ao backend.
7. Implementar livro-razão DuckDols e testes de concorrência/idempotência.
8. Só depois avaliar pagamentos reais, sempre desligados até configuração e aprovação do responsável.
9. Otimizar o site e validar build, testes e instaladores.

## Segurança e estado

Este arquivo é um plano de arquitetura, não um backend operacional. Nenhum endpoint, banco, runtime, pagamento, importador ou Gamepass é ativado por este documento. Não armazenar segredos, chaves Pix, dados bancários ou tokens no Git.
