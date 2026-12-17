# Arquitectura inicial

```text
Browser (React + Vite)
   │ /api/* proxy em desenvolvimento
   ▼
REST API (Express, /api/v1)
   │ Prisma Client
   ▼
PostgreSQL
```

## Regras de organização

- `apps/web/src/app` compõe a aplicação e navegação; `features` agrupa páginas e comportamento por domínio.
- `apps/api/src/modules/<domínio>` contém routes, controllers e services. As rotas são montadas em `routes/index.ts` e versionadas em `/api/v1`.
- `packages/database` é a fonte única do schema e da instância Prisma.
- `packages/shared` recebe tipos e contratos sem lógica de interface ou acesso a dados.
- Variáveis de ambiente são validadas no arranque da API. Segredos reais ficam em `.env`, que não deve ser versionado.

## Modelo de dados

As entidades e restrições iniciais estão em `packages/database/prisma/schema.prisma`. As chaves compostas evitam reacções, inscrições e pedidos de colaboração duplicados. As relações usam eliminação em cascata para os dados dependentes do utilizador ou registo principal.

## Contratos da API

Respostas de sucesso usam `{ "data": ... }`. Erros usam `{ "error": { "code": ..., "message": ... } }`. O endpoint de saúde está disponível em `GET /api/v1/health`.

## Autenticação

- `POST /api/v1/auth/register` cria membro e perfil inicial.
- `POST /api/v1/auth/login` valida a palavra-passe e cria uma sessão.
- `GET /api/v1/auth/me` devolve a identidade da sessão actual e exige autenticação.
- `POST /api/v1/auth/logout` invalida a sessão no PostgreSQL e limpa o cookie.
- `GET /api/v1/health/ready` confirma a ligação ao PostgreSQL.

O cliente recebe apenas um token aleatório num cookie `HttpOnly`, `SameSite=Lax`; a API guarda no banco o hash SHA-256 desse token, nunca o valor original. As palavras-passe são armazenadas com bcrypt (12 rounds). Em produção o cookie usa `Secure`. Login e registo têm rate limit próprio, e pedidos com origem explícita fora de `WEB_ORIGIN` são recusados. Prisma usa uma base `windlab_shadow` separada para validar migrações localmente.
