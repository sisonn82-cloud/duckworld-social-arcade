# DuckDols — pagamentos opcionais (planejamento)

## Objetivo

Permitir que adultos responsáveis pela operação do Duck ofereçam, futuramente, pacotes opcionais de DuckDols. A compra nunca será obrigatória. A carteira também poderá receber DuckDols por mecanismos gratuitos definidos pelo jogo.

## Situação atual

- Pacotes definidos no backend: starter (100), plus (500), mega (1.200) e ultra (3.000).
- Existe registro de pedidos e crédito simulado no sandbox.
- O endpoint de status informa que pagamentos reais estão desativados.
- Não existe integração de produção com banco, adquirente ou provedor.
- Não há credenciais nem contrato comercial configurados no repositório.

## Sobre o Banrisul

O Banrisul mantém um Portal do Desenvolvedor com documentação de APIs, inclusive documentação de API de Pagamentos. O próprio portal informa que o uso depende de cadastro, criação de aplicação, associação às APIs, credenciais, testes em sandbox e validação/liberação para produção. Algumas soluções exigem parceria comercial.

Referências oficiais:
- Portal do Desenvolvedor: https://developers.banrisul.com.br/
- Documentação da API de Pagamentos: https://developers.banrisul.com.br/pages/docs/parceiros-banrisul/pagamentos-v1.html

Ter uma conta bancária Banrisul, por si só, não comprova que a conta tenha contratação e autorização para receber pagamentos de uma loja virtual via API. O responsável adulto deve confirmar diretamente com o banco quais produtos e requisitos se aplicam ao Duck.

## Regras obrigatórias antes de qualquer produção

1. O responsável adulto titular/representante do negócio deve confirmar elegibilidade, contratação, tarifas, titularidade e obrigações legais diretamente com o Banrisul.
2. O responsável adulto deve conduzir cadastro, aprovação e configuração das credenciais em ambiente privado. Não enviar senhas, tokens, dados bancários ou documentos pelo chat ou para o Git.
3. A integração deve usar apenas a documentação oficial e credenciais de sandbox até homologação.
4. O backend deve validar a confirmação autenticada do provedor, identificador do pedido, valor, moeda, status e titularidade; nunca confiar em confirmação enviada pelo navegador.
5. Crédito da carteira e registro no ledger devem ocorrer na mesma transação, com idempotência para impedir crédito duplicado.
6. Reembolsos, cancelamentos, chargebacks, suporte e conciliação precisam de política definida pelo responsável.
7. Pagamentos reais permanecem desativados até que o responsável adulto e o provedor concluam todos os requisitos e testes.

## Contrato técnico esperado (a implementar depois da aprovação técnica)

- Criar pedido pendente no servidor usando o pacote e preço definidos no servidor.
- Encaminhar o comprador para o fluxo oficial de pagamento hospedado/indicado pelo provedor, sem coletar dados de cartão no Duck.
- Receber notificação server-to-server autenticada do provedor.
- Consultar/validar a transação conforme documentação oficial.
- Creditar os DuckDols uma única vez e registrar a transação.
- Exibir o resultado e o histórico ao jogador.

## Estado

Este documento é planejamento, não integração ativa. Nenhum pagamento real é criado, autorizado ou processado por este documento. O endpoint de pagamentos deve continuar em modo `disabled` até a configuração e homologação realizadas pelo responsável adulto.
