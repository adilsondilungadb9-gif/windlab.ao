# Publicação da WindLab

O projecto mantém a estrutura de monorepo. Os comandos abaixo são executados a partir da raiz do repositório.

## 1. Repositório

Publica o código num repositório Git e confirma que os ficheiros locais de ambiente não foram incluídos.

## 2. PostgreSQL no Neon

Cria um projecto no Neon. Usa as ligações fornecidas pelo serviço na configuração de ambiente do Render para `DATABASE_URL`, `DIRECT_URL` e `SHADOW_DATABASE_URL`. A aplicação usa Prisma e migrações em `packages/database/prisma/migrations`.

Este processo cria a estrutura da base de dados. Os dados locais existentes exigem uma migração separada.

## 3. API no Render

No Render, cria um Blueprint a partir do repositório para usar `render.yaml`. O serviço está definido no plano gratuito. Completa as variáveis exigidas pela aplicação no ambiente do serviço. O ficheiro configura a compilação, as migrações e o arranque da API.

O serviço gratuito pode adormecer após inactividade e demorar a responder ao primeiro pedido. O plano gratuito não exige cartão, segundo a [documentação de alojamento Node.js do Render](https://render.com/hosting/nodejs).

O comando de arranque aplica as migrações existentes em cada reinício. Confirma a conclusão do deploy nos registos do Render.

## 4. Frontend no Cloudflare Pages

Importa o mesmo repositório no Cloudflare Pages e utiliza estas opções.

| Opção | Valor |
| --- | --- |
| Directório raiz | raiz do repositório |
| Comando de build | `npm run build --workspace @windlab/web` |
| Directório de saída | `apps/web/dist` |
| Versão de Node | `22.21.0` |

A função em `functions/api/v1/[[path]].ts` encaminha os pedidos da interface para a API, mantendo a sessão no mesmo domínio do frontend. Define `API_ORIGIN` nas variáveis de ambiente do Cloudflare Pages com o endereço HTTPS da API no Render, sem acrescentar `/api/v1`. Define `WEB_ORIGIN` no Render com o endereço HTTPS do projecto Cloudflare Pages.

Mantém `VITE_API_BASE_URL` sem configuração para a interface usar `/api/v1` através da função do Pages.

## 5. Validação

Depois de publicar, verifica a página inicial, a disponibilidade da API e as funcionalidades com uma conta de teste. A integração da sessão entre os domínios precisa de validação técnica antes de disponibilizar a plataforma aos membros.

## Referências

- [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Render](https://render.com/docs/deploy-node-express-app)
- [Neon](https://neon.com/docs)
