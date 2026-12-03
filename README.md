# TCC — Turborepo (web + api + types/contracts/utils)

## Stack e módulos principais

- **apps/web**: `create-next-app` (Next 16 + Tailwind v4) + `shadcn init/add` (button, input, label, tooltip, table, chart, card) + nuqs + Zustand + Zod + TanStack Table + TanStack Query + Recharts dentro do ChartContainer do shadcn (o TanStack não tem lib de charts) + React Hook Form + @hookform/resolvers (zod)
- **apps/api**: `nest new` (NestJS) + nestjs-zod (pipe global) + Drizzle ORM + Postgres + Better Auth
- **packages/types**: `ApiErrorPayload`, `FieldError`, `ErrorCode`
- **packages/contracts**: schemas Zod compartilhados para autenticação, catálogo, cesta, solicitações e importações
- **packages/utils**: `AppError`, `createAppError`, `throwAppError`, `Errors.*`

O backend é um monólito modular NestJS. Os módulos de produção são `catalog`, `baskets`, `orders` e `imports`; o ConnectPlug entra somente por arquivos CSV/XLSX manuais nesta primeira versão.

## Padrão de erro

Falha sempre retorna:

```json
{
  "success": false,
  "code": "CANNOT_APPLY_DISCOUNT",
  "message": "Cannot apply discount to this order.",
  "error": [
    {
      "key": "discount_code",
      "message": "The discount code is invalid or has expired.",
      "regex": "^[A-Z0-9]{5,10}$",
      "validation": "discount_code.required.min_length=5.max_length=10.format=alphanumeric"
    }
  ]
}
```

### Backend — lançar erro

```ts
import { Errors, throwAppError } from "@repo/utils";

// helper pronto
throw Errors.cannotApplyDiscount();

// ou custom
throwAppError({
  code: "CANNOT_APPLY_DISCOUNT",
  message: "Cannot apply discount to this order.",
  status: 409,
  error: [
    {
      key: "discount_code",
      message: "...",
      regex: "^[A-Z0-9]{5,10}$",
      validation: "discount_code...",
    },
  ],
});
```

Validação de entrada usa **nestjs-zod**: DTOs via `createZodDto(schema)` + `app.useGlobalPipes(new ZodValidationPipe())`. O `AppErrorFilter` converte `AppError`, `ZodValidationException`, `ZodError` e `HttpException` para o formato acima.

### Frontend — dicionário + forms

- `apps/web/src/lib/error-dictionary.ts`: `CODE_MESSAGES` + `FIELD_MESSAGES` → `friendlyTitle/code`, `friendlyFieldMessage`. Nunca exiba `message` cru da API.
- `apps/web/src/lib/error-form.ts`: `applyApiErrorsToForm(payload, setError)` joga cada `error[]` no field do RHF já traduzido.
- `apps/web/src/lib/api.ts`: `apiPost()` lança o payload padronizado quando `!res.ok`.
- Exemplo completo em `apps/web/src/components/discount-form.tsx` (RHF + `zodResolver(applyDiscountSchema)` + dicionário + banner via Zustand).

### Contrato de resposta da API

Endpoints da aplicação sempre respondem com um envelope explícito:

```json
{ "success": true, "data": { "id": "..." } }
```

Falhas seguem o envelope padronizado descrito acima:

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed.",
  "error": []
}
```

O interceptor global do Nest envelopa respostas de sucesso que ainda não estejam padronizadas. Rotas de protocolo externo, como `/v1/auth/*` do Better Auth, são explicitamente excluídas desse interceptor.

## Como rodar

```bash
docker compose up -d        # postgres
cp .env.example .env        # ajuste se preciso
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

pnpm install
pnpm --filter api db:generate
pnpm --filter api db:migrate
pnpm dev                     # web :3000 + api :3001
```

Para importar uma planilha manualmente, um usuário STAFF/ADMIN envia o arquivo para `POST /v1/imports/connectplug` como multipart, com o campo `dataType=PRODUCTS` ou `dataType=CUSTOMERS` e o campo `file`. Cada execução fica registrada em `GET /v1/imports/connectplug`.

Verificações do monorepo:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter api test
pnpm --filter web e2e:auth
```

Teste rápido: `POST http://localhost:3001/v1/discounts/apply` com `{"orderId":"<uuid>","discountCode":"ERRADO"}` → recebe `CANNOT_APPLY_DISCOUNT`.
