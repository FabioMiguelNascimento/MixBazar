# Design

## Context

O repositório possui um `apps/mockup` visualmente avançado, mas seus dados, contexts e regras em memória não são a base técnica do produto. A aplicação principal será construída em `apps/web`, com `apps/api` como backend NestJS, PostgreSQL/Drizzle como persistência e pacotes compartilhados para contratos e tipos. As decisões de comportamento estão nas especificações desta mudança.

Restrições relevantes:

- Não haverá gateway de pagamento.
- A criação da solicitação exige uma conta autenticada.
- A confirmação operacional será encaminhada pelo WhatsApp.
- O ConnectPlug será importado por planilhas; a automação do download é posterior.
- O projeto atende uma única unidade do Mix Bazar.

## Goals / Non-Goals

**Goals:**

- Criar uma aplicação web real, independente da implementação interna do mockup.
- Persistir identidade, catálogo, carrinhos, cestas, solicitações e histórico.
- Garantir que cada solicitação preserve os preços e dados comerciais do momento do envio.
- Separar dados sincronizados do ConnectPlug dos dados próprios do Mix Bazar.
- Manter contratos de entrada e saída compartilhados entre frontend e backend.
- Permitir evolução futura para login social, estoque e automação de importação.

**Non-Goals:**

- Implementar pagamento online.
- Transformar o mockup em código de produção por cópia direta.
- Criar microserviços ou infraestrutura de mensageria para o primeiro MVP.
- Automatizar o ConnectPlug antes de validar o importador manual.
- Implementar estoque completo sem uma decisão sobre a fonte de disponibilidade.

## Decisions

### Aplicações e fronteiras

`apps/web` será o único frontend de produção. Ele consumirá a API por contratos compartilhados e poderá reutilizar componentes visuais de `packages/ui`, seguindo `design.md`. `apps/mockup` será preservado como protótipo e referência de UX, sem ser importado pelo frontend principal.

`apps/api` será um monólito modular NestJS. Cada módulo representa uma capacidade de negócio e expõe seus casos de uso por controladores HTTP. Essa opção mantém o sistema simples para uma unidade comercial e permite separar responsabilidades sem o custo operacional de microserviços.

Alternativa descartada: criar a aplicação principal diretamente dentro do mockup. Isso carregaria estados em memória e decisões de demonstração para o produto real.

### Identidade e autorização

Better Auth será self-hosted dentro da API, usando PostgreSQL/Drizzle para usuários, contas e sessões. O MVP oferece cadastro e login por e-mail e senha; telefone é dado obrigatório do perfil para contato, não um segundo mecanismo de autenticação. Google fica como extensão posterior.

O domínio usa os papéis `CUSTOMER`, `STAFF` e `ADMIN`. A API é a autoridade para sessão, propriedade de dados e autorização; a UI apenas esconde ou exibe ações conforme o contexto.

A autenticação será especificada e validada em três camadas complementares: `customer-auth-api` descreve o comportamento do backend e seus envelopes; `customer-auth-web` descreve a experiência real no `apps/web`; `customer-auth-e2e` descreve os testes de navegador que comprovam a integração entre as duas camadas. Recuperação de senha, login por telefone/OTP e Google ficam fora da primeira fatia.

### Modelo de carrinho, cesta e solicitação

Carrinho e cesta são conceitos distintos. O carrinho reúne produtos ou cestas para revisão posterior. A cesta é uma composição nomeada que pode conter produtos de categorias diferentes e complementos. Uma solicitação pode ser criada a partir de uma cesta ou diretamente do carrinho.

Visitantes podem preparar estado local antes de autenticar. Ao entrar ou cadastrar, esse estado será associado ao usuário antes da finalização. Não será criado pedido anônimo.

### Snapshots comerciais

No envio da solicitação, os itens serão copiados para registros históricos com nome, opções, quantidade, preço unitário e totais. Alterações posteriores no catálogo não modificarão solicitações existentes. O histórico de status também será append-only para preservar auditoria do atendimento.

### Estados de atendimento

O backend usará os estados `REQUESTED`, `IN_SERVICE`, `CONFIRMED`, `PREPARING`, `COMPLETED` e `CANCELLED`. A aplicação exibirá rótulos em português. Transições serão validadas no domínio, e cada mudança guardará ator, horário, estado anterior, novo estado e observação opcional.

### WhatsApp

O sistema não confirmará pagamento nem dependerá de webhook do WhatsApp no MVP. Depois de persistir a solicitação, a API produzirá um resumo determinístico e uma URL de encaminhamento. Reabrir o encaminhamento reutiliza a solicitação existente e não cria duplicidade.

### Importação ConnectPlug

O primeiro importador receberá XLSX/CSV manualmente. O pipeline será dividido em recebimento, parsing, validação, normalização, sincronização idempotente e relatório. Identificadores externos serão armazenados para impedir duplicidade.

Campos próprios do Mix Bazar, como favoritos, cestas, carrinhos, solicitações e histórico, não serão sobrescritos por importações. Playwright será um adaptador posterior responsável somente por obter arquivos; não conterá regras de importação.

### Contratos e erros

Schemas Zod compartilhados em `packages/contracts` representarão comandos e respostas relevantes. Tipos de domínio e payloads de erro ficarão em `packages/types`; helpers de erro permanecerão em `packages/utils`. A API continuará retornando o formato padronizado existente, e a aplicação web usará o dicionário de mensagens sem exibir mensagens cruas de infraestrutura.

## Risks / Trade-offs

- **[Risco]** A disponibilidade real dos produtos pode divergir do ConnectPlug. → Tratar disponibilidade como campo importado/administrado e deixar o estoque transacional fora do primeiro MVP.
- **[Risco]** Mudanças nas colunas das planilhas quebrarem o importador. → Validar cabeçalhos, registrar versões/diagnósticos e rejeitar arquivos incompletos sem substituir dados válidos.
- **[Risco]** A sessão local do visitante ser perdida durante login. → Persistir o estado temporário no frontend e executar uma etapa explícita de merge após autenticação.
- **[Risco]** Dados do mockup influenciarem indevidamente o domínio. → Usar as especificações como fonte de verdade e revisar cada tela do `apps/web` contra contratos da API.
- **[Risco]** Mensagens de WhatsApp conterem dados desatualizados. → Gerar o conteúdo a partir do snapshot persistido da solicitação, nunca do catálogo atual.

## Migration Plan

1. Padronizar a ferramenta e o pipeline do monorepo.
2. Gerar migrações para identidade, catálogo e capacidades de pedido.
3. Implementar autenticação e autorização.
4. Implementar catálogo e contratos de consulta.
5. Implementar carrinho, cesta e criação de solicitação.
6. Implementar consulta administrativa e transições de atendimento.
7. Implementar importação manual ConnectPlug.
8. Conectar progressivamente as telas reais de `apps/web`.

Cada etapa deve ser implantada com migração compatível e testes de contrato. Em caso de falha, a aplicação pode voltar à versão anterior enquanto a migração é revertida apenas se não houver dados novos; migrações destrutivas não fazem parte desta mudança.
