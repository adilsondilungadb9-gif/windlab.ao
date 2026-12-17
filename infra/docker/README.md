# Docker local

O serviço PostgreSQL de desenvolvimento está definido em `../../docker-compose.yml`. Inicia-o a partir da raiz do repositório com `docker compose up -d database`.

Esta configuração só inicia a base de dados. A API e o frontend correm nos scripts npm para permitir hot reload durante o desenvolvimento.
