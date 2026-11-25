# Tasks

## 1. Fundação do projeto

- [ ] 1.1 Padronizar a versão de pnpm entre a raiz e os workspaces e verificar `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` e `pnpm build` na raiz.
- [ ] 1.2 Definir os contratos iniciais de identidade, catálogo, carrinho, cesta, solicitação e importação em `packages/contracts` e `packages/types`, verificando compilação dos pacotes compartilhados.
- [ ] 1.3 Criar a estrutura modular da API e registrar convenções de autorização, erros e respostas, verificando que a API inicia e mantém o formato de erro existente.

## 2. Persistência e autenticação

- [x] 2.1 Ajustar o schema Drizzle para Better Auth, perfis de cliente, papéis e índices necessários, gerando e aplicando uma migração em um PostgreSQL local limpo.
- [x] 2.2 Configurar Better Auth self-hosted com e-mail e senha, cadastro, login, logout e sessão, verificando os fluxos por testes de integração.
- [x] 2.3 Implementar autorização para `CUSTOMER`, `STAFF` e `ADMIN`, verificando que clientes não acessam dados administrativos ou perfis de terceiros.
- [ ] 2.4 Criar as telas reais de cadastro, login e estado de sessão em `apps/web`, verificando preservação do carrinho/cesta durante autenticação.
- [x] 2.5 Criar testes de contrato da API para cadastro, login, sessão, autorização e envelopes de resposta, verificando códigos e payloads sem mensagens internas.
- [x] 2.6 Criar testes E2E via navegador para cadastro, login, logout, persistência de sessão, erro de credencial e bloqueio de área administrativa.

## 3. Catálogo

- [ ] 3.1 Criar tabelas e migrações de categorias, produtos, imagens, variações e opções, verificando constraints e relacionamentos no banco.
- [ ] 3.2 Implementar endpoints de consulta pública do catálogo com filtro por categoria e busca, verificando contratos e casos de produto inativo.
- [ ] 3.3 Implementar operações administrativas de categoria e produto, verificando autorização, validação e ativação/desativação.
- [ ] 3.4 Implementar catálogo, busca, detalhe de produto e seleção de opções em `apps/web`, verificando que a UI consome somente a API real.

## 4. Carrinho e cestas

- [ ] 4.1 Criar tabelas e contratos de carrinhos, itens de carrinho, cestas e itens de cesta, verificando quantidades, opções e propriedade do cliente.
- [ ] 4.2 Implementar criação e edição de cesta com produtos de categorias diferentes e complementos, verificando recálculo de subtotais.
- [ ] 4.3 Implementar estado temporário de visitante e merge após login/cadastro, verificando que nenhum item válido é perdido ou duplicado.
- [ ] 4.4 Implementar as telas reais de carrinho, cesta e revisão em `apps/web`, verificando estados vazio, indisponível e inválido.

## 5. Solicitações de compra

- [ ] 5.1 Criar tabelas e migrações de solicitações, itens com snapshot comercial e histórico de status, verificando preservação de preços após alteração do catálogo.
- [ ] 5.2 Implementar criação autenticada de solicitação sem pagamento, verificando que `customer_id` é obrigatório e que visitantes são redirecionados para autenticação.
- [ ] 5.3 Implementar máquina de estados `REQUESTED`, `IN_SERVICE`, `CONFIRMED`, `PREPARING`, `COMPLETED` e `CANCELLED`, verificando transições válidas e rejeição das inválidas.
- [ ] 5.4 Implementar geração determinística da mensagem e URL do WhatsApp, verificando que reabrir o encaminhamento não duplica a solicitação.
- [ ] 5.5 Implementar revisão/finalização do pedido em `apps/web`, verificando o fluxo completo do catálogo até o encaminhamento ao WhatsApp.

## 6. Atendimento administrativo

- [ ] 6.1 Implementar consulta administrativa de solicitações com filtros por status e cliente, verificando restrição aos papéis autorizados.
- [ ] 6.2 Implementar atualização de status e observações com histórico de ator e timestamp, verificando atualização refletida para o cliente.
- [ ] 6.3 Implementar histórico de solicitações do cliente, verificando que cada cliente visualiza apenas os próprios registros.
- [ ] 6.4 Criar telas administrativas correspondentes em `apps/web` usando os padrões de `design.md`, verificando acessibilidade e estados de carregamento/erro.

## 7. Importação ConnectPlug

- [ ] 7.1 Criar tabelas e contratos de importação, identificadores externos e histórico de execuções, verificando auditoria de arquivo e contagens.
- [ ] 7.2 Implementar parser e validação de XLSX/CSV para produtos e clientes, verificando cabeçalhos obrigatórios, linhas inválidas e mensagens de diagnóstico.
- [ ] 7.3 Implementar sincronização idempotente e atualização seletiva, verificando que reimportação não duplica dados nem sobrescreve dados próprios do Mix Bazar.
- [ ] 7.4 Implementar upload e histórico administrativo de importações manuais, verificando funcionamento sem qualquer automação Playwright.

## 8. Integração e documentação

- [ ] 8.1 Adicionar testes E2E da jornada principal: catálogo, carrinho, cesta, autenticação, solicitação e WhatsApp, verificando a criação de uma única solicitação.
- [ ] 8.2 Atualizar README e exemplos de ambiente com os comandos de banco, autenticação, execução do web/API e importação manual, verificando que um novo ambiente consegue seguir o guia.
- [ ] 8.3 Executar `pnpm lint`, `pnpm typecheck`, `pnpm build` e a suíte de testes completa, corrigindo regressões antes de considerar a primeira fatia pronta.

## Workflow follow-up

- Revisar os artefatos com o responsável pelo TCC antes de iniciar a implementação.
- Aplicar a mudança usando o fluxo OpenSpec de implementação.
- Arquivar a mudança somente após os critérios de aceitação e verificações estarem concluídos.
