# DuckDols — integração de pagamentos

## Estado atual

- Pagamentos reais: **DESATIVADOS**.
- Provedor: **AINDA NÃO ESCOLHIDO**.
- Checkout real, webhook real e liquidação: **NÃO IMPLEMENTADOS**.
- Os endpoints `sandbox` são apenas simulações de desenvolvimento e nunca comprovam uma transferência de dinheiro.

Não altere `PAYMENTS_MODE=disabled` até que o responsável adulto escolha o provedor, conclua o cadastro e configure as credenciais no gerenciador de segredos do servidor. Nunca coloque chaves, tokens, dados bancários ou URLs privadas neste repositório.

## Fluxo obrigatório quando um provedor for escolhido

1. O backend autentica o usuário e cria um pedido pendente usando o pacote e o preço definidos no servidor.
2. O backend solicita o checkout ao provedor usando uma chave de idempotência e associa o identificador externo ao pedido interno.
3. O navegador recebe somente a URL de checkout hospedada pelo provedor. Nunca recebe segredo do provedor.
4. O provedor envia um webhook ao backend. A implementação específica do provedor deve verificar a assinatura sobre o corpo bruto, conforme a documentação oficial dele, além de validar timestamp/replay quando suportado.
5. O backend consulta ou valida a transação com o provedor e confere: identificador externo, pedido interno, valor em centavos, moeda, status final e conta/ambiente correto.
6. Em uma única transação PostgreSQL, bloqueia o pedido, registra o evento externo com unicidade, credita a carteira e grava o ledger. Repetições do webhook não podem creditar novamente.
7. Eventos de falha, cancelamento, estorno e chargeback devem ser registrados e tratados por fluxo próprio; nunca apagar o histórico do ledger.

## Regras de segurança

- Não confiar em preço, quantidade de DuckDols, status ou ID de usuário enviados pelo navegador.
- Não creditar com base em redirecionamento do checkout; somente confirmação autenticada do provedor.
- Validar valores inteiros em centavos e moeda explicitamente.
- Rejeitar assinatura ausente/inválida, eventos antigos/repetidos e pedidos incompatíveis.
- Usar transações e restrições UNIQUE no banco para idempotência, inclusive sob concorrência.
- Limitar taxa, tamanho do corpo e tipos de conteúdo do webhook.
- Não registrar tokens, segredos, dados de cartão ou payloads sensíveis nos logs.
- Manter sandbox e produção isolados, com credenciais e endpoints separados.
- O responsável adulto deve revisar termos, taxas, regras de idade e requisitos legais do provedor antes de qualquer ativação.

## Contrato de implementação

O arquivo `backend/src/payment-provider.ts` define a interface que um adaptador específico deverá implementar. Não existe adaptador ativo. A interface, sozinha, não cria cobranças nem valida webhooks.

## Checklist de liberação

- [ ] Responsável adulto escolheu e configurou um provedor compatível.
- [ ] Adaptador implementado conforme documentação oficial e testado em sandbox.
- [ ] Migração de pedidos/eventos aplicada ao banco de produção.
- [ ] Webhook autenticado e testes de repetição/concorrência aprovados.
- [ ] Testes de valor, moeda, pedido, cancelamento, estorno e chargeback aprovados.
- [ ] Revisão de segurança e configuração de segredos concluídas.
- [ ] Responsável adulto autorizou explicitamente a ativação.
