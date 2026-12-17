# Roadmap — WindLab Community

## Fundação concluída nesta etapa

- Monorepo npm com `apps/web`, `apps/api` e pacotes partilhados.
- Frontend existente organizado por aplicação e funcionalidade.
- API Express modular com configuração validada, Helmet, CORS, limite de pedidos, erros consistentes e `GET /api/v1/health`.
- Schema inicial PostgreSQL/Prisma para membros, perfis, feed, comentários, reacções, projectos, colaboração, eventos, notificações e denúncias.
- PostgreSQL de desenvolvimento via Docker Compose.
- Registo, login, logout e consulta da sessão por cookie HttpOnly, com sessões persistidas e passwords com bcrypt.
- Protecção das rotas do dashboard e endpoint de prontidão que verifica a ligação ao PostgreSQL.
- Consulta, edição e perfil público de membros, incluindo competências, com validação e persistência no PostgreSQL.

## Próximos módulos

1. Recuperação de palavra-passe e fluxo de verificação de email.
2. Feed: publicações, comentários e reacções com paginação.
3. Explorar membros e pesquisa ligados à base de dados.
4. Projectos e pedidos de colaboração.
5. Actividades e inscrições.
6. Moderação e administração com RBAC aplicado a cada rota.

## Decisões e limites

- O frontend usa Vite/React em vez de Next.js para manter a aplicação leve e independente do servidor da API.
- A API REST é uma aplicação Node/Express separada.
- PostgreSQL e Prisma são a base de persistência escolhida.
- Os cartões de demonstração no frontend não são dados persistidos e devem ser substituídos quando os endpoints estiverem prontos.
- A autenticação de sessão está implementada; recuperação de palavra-passe, verificação de email e RBAC nas rotas de produto ficam para as próximas etapas.
