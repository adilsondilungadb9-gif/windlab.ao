# Publicação da WindLab

O projecto mantém a estrutura de monorepo. Os comandos abaixo são executados a partir da raiz do repositório.

## 1. Repositório

Publica o código num repositório Git e confirma que os ficheiros locais de ambiente não foram incluídos.

## 2. PostgreSQL e Storage no Supabase

Cria um projecto Supabase e usa o PostgreSQL desse projecto como base da aplicação. Em **Connect**, copia a ligação **Session pooler** para `DATABASE_URL` e `DIRECT_URL`. O Render não suporta IPv6; o pooler de sessão do Supabase permite a ligação IPv4 e mantém sessões compatíveis com as migrações Prisma. Não uses a ligação do PostgreSQL local do Docker.

No Supabase, abre **Storage** e cria o bucket público `profile-photos`. A API usa esse bucket para fotos de perfil, capas de projectos e flyers de actividades. A chave secreta do Supabase fica apenas no Render, no campo `SUPABASE_SECRET_KEY`; a aplicação não precisa da chave pública no frontend porque as operações passam pela API WindLab.

Este processo aplica a estrutura das migrações em `packages/database/prisma/migrations`, mas não copia os registos do PostgreSQL local nem os ficheiros do projecto Supabase antigo. Migra esses dados antes de mudar os utilizadores para o novo projecto.

## 3. API no Render

No Render, cria um Blueprint a partir do repositório para usar `render.yaml`. O serviço está definido no plano gratuito. Completa as variáveis exigidas pela aplicação no ambiente do serviço. O ficheiro configura a compilação, as migrações e o arranque da API.

O serviço gratuito pode adormecer após inactividade e demorar a responder ao primeiro pedido. O plano gratuito não exige cartão, segundo a [documentação de alojamento Node.js do Render](https://render.com/hosting/nodejs).

O comando de arranque aplica as migrações existentes em cada reinício. Confirma a conclusão do deploy nos registos do Render.

## 4. Frontend no Cloudflare Workers

O frontend usa Workers Static Assets com configuração explícita em `wrangler.jsonc`. O ficheiro aponta para `apps/web/dist` e encaminha `/api/v1/*` pela função `apps/web/worker.ts`. Assim, o comando `npx wrangler deploy` pode continuar a ser executado na raiz do monorepo sem a detecção automática escolher o workspace errado.

| Opção | Valor |
| --- | --- |
| Directório raiz | raiz do repositório |
| Comando de build | `npm run build --workspace @windlab/web` |
| Comando de deploy | `npx wrangler deploy` |
| Versão de Node | `22.21.0` |

Define `API_ORIGIN` nas variáveis de ambiente do Worker com o endereço HTTPS da API no Render, sem acrescentar `/api/v1`. Define `WEB_ORIGIN` no Render com o endereço HTTPS `workers.dev` do Worker.

Mantém `VITE_API_BASE_URL` sem configuração para a interface usar `/api/v1` através do Worker.

## 5. Validação

Depois de publicar, verifica a página inicial, a disponibilidade da API e as funcionalidades com uma conta de teste. A integração da sessão entre os domínios precisa de validação técnica antes de disponibilizar a plataforma aos membros.

## Referências

- [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Render](https://render.com/docs/deploy-node-express-app)
- [Supabase: ligação ao PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase: criação de buckets](https://supabase.com/docs/guides/storage/buckets/creating-buckets)
