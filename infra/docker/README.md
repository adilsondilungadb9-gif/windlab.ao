# Docker local

O serviço PostgreSQL de desenvolvimento está definido em `../../docker-compose.yml`. Inicia-o a partir da raiz do repositório com `docker compose up -d database`.

Depois de iniciar a base de dados, aplica as migrações existentes uma vez com `npm run db:deploy`. O comando `npm run db:migrate` fica disponível para criar migrações novas durante o desenvolvimento e requer uma base shadow separada.

As variáveis `DATABASE_URL` e `DIRECT_URL` apontam para este PostgreSQL local. O Supabase é usado apenas para guardar as fotografias de perfil através das variáveis `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e `SUPABASE_STORAGE_BUCKET`.

A API e o frontend correm nos scripts npm para permitir hot reload durante o desenvolvimento. Com o Docker e as migrações prontos, inicia ambos com `npm run dev`.
