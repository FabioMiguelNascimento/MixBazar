# Proposal

## Why

O Mix Bazar possui um mockup visual amplo, mas ainda não possui a aplicação principal nem um domínio persistido para catálogo, clientes, cestas e solicitações de compra. Esta mudança transforma as decisões do TCC em uma primeira base funcional, mantendo o mockup apenas como referência de UI e experiência.

## What Changes

- Criar autenticação de clientes e usuários administrativos com Better Auth, PostgreSQL e Drizzle.
- Implementar catálogo persistido com categorias, produtos, imagens, variações e opções.
- Permitir que clientes autenticados criem e finalizem carrinhos e cestas personalizadas.
- Registrar solicitações de compra com itens, preços congelados, cliente responsável e histórico de status.
- Gerar a mensagem de solicitação para encaminhamento ao WhatsApp, sem gateway de pagamento.
- Disponibilizar consulta administrativa e atualização do atendimento das solicitações.
- Definir contratos compartilhados entre API e aplicação web.
- Preparar a importação manual de planilhas do ConnectPlug, deixando a automação com Playwright para uma etapa posterior.
- Manter `apps/mockup` fora da implementação técnica; somente padrões visuais de `design.md` e componentes reutilizáveis aprovados poderão ser reaproveitados.

## Capabilities

### New Capabilities

- `customer-auth`: cadastro, login, sessões, perfis de cliente e autorização básica.
- `customer-auth-api`: contrato HTTP, sessões, autorização e envelopes de resposta da autenticação.
- `customer-auth-web`: telas reais de cadastro, login e estado autenticado no `apps/web`.
- `customer-auth-e2e`: cenários de navegador para validar a jornada de autenticação ponta a ponta.
- `catalog`: categorias, produtos, imagens, variações e opções consultáveis pelo cliente e administráveis pela equipe.
- `basket-ordering`: carrinho, cestas personalizadas, complementos, solicitação de compra e geração da mensagem para WhatsApp.
- `order-management`: acompanhamento do pedido pelo cliente e consulta/atualização administrativa com histórico de status.
- `connectplug-import`: importação manual, validação, normalização, idempotência e histórico de planilhas do ConnectPlug.

### Modified Capabilities

Nenhuma. O projeto ainda não possui especificações de capacidades existentes.

## Impact

- `apps/api`: novos módulos de autenticação, catálogo, cestas, pedidos, administração e importação.
- `apps/web`: aplicação principal real, sem depender da lógica ou dos dados de `apps/mockup`.
- `packages/contracts`, `packages/types` e `packages/utils`: contratos de domínio, payloads de erro e utilitários compartilhados.
- PostgreSQL/Drizzle: novas tabelas, índices, constraints e migrações.
- Better Auth: sessões, usuários, contas e futura extensão para login social.
- WhatsApp: apenas preparação de mensagem e encaminhamento; nenhuma confirmação de pagamento será processada pela plataforma.
- ConnectPlug: entrada inicial por arquivo XLSX/CSV; automação Playwright fica fora da primeira fatia.
