CREATE TABLE "LearningResource" (
    "id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "author" VARCHAR(160),
    "description" VARCHAR(1000) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "level" "LearningLevel",
    "url" VARCHAR(2048) NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LearningResource_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LearningResource_isPublished_category_level_createdAt_idx"
ON "LearningResource"("isPublished", "category", "level", "createdAt");

ALTER TABLE "LearningResource"
ADD CONSTRAINT "LearningResource_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "LearningTrack" ("id", "slug", "title", "description", "category", "level", "durationWeeks", "isPublished", "createdById", "createdAt", "updatedAt") VALUES
('a1000000-0000-4000-8000-000000000003', 'logica-de-programacao-iniciante', 'Lógica de Programação', 'Começa do princípio: aprende a decompor problemas e a construir algoritmos antes de escolher uma linguagem ou área de programação.', 'Programação', 'BEGINNER', 5, true, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "LearningStep" ("id", "trackId", "position", "title", "description", "outcome", "resourceUrl", "estimatedMinutes", "projectRequired", "createdAt", "updatedAt") VALUES
('a2000000-0000-4000-8000-000000000017', 'a1000000-0000-4000-8000-000000000003', 1, 'Pensamento computacional e algoritmos', 'Divide problemas do dia a dia em passos pequenos. Escreve um algoritmo em linguagem simples e identifica entradas, processamento e resultados.', 'Consegues descrever uma solução como uma sequência clara de passos.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000018', 'a1000000-0000-4000-8000-000000000003', 2, 'Variáveis e tipos de dados', 'Pratica guardar texto, números e valores lógicos. Dá nomes claros às variáveis e acompanha como os valores mudam durante um algoritmo.', 'Consegues escolher e usar variáveis para representar dados.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000019', 'a1000000-0000-4000-8000-000000000003', 3, 'Operadores e expressões', 'Usa operações matemáticas, comparações e operadores lógicos em situações simples. Verifica o resultado de cada expressão com exemplos.', 'Consegues construir e avaliar expressões básicas.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000003', 4, 'Condições e decisões', 'Desenha caminhos diferentes com se/senão. Pratica regras como validar uma idade, calcular uma classificação ou decidir se uma condição foi cumprida.', 'Consegues representar decisões e prever cada resultado possível.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000021', 'a1000000-0000-4000-8000-000000000003', 5, 'Repetições e ciclos', 'Repete tarefas com uma condição de paragem. Compara repetir enquanto uma condição for verdadeira e repetir um número definido de vezes.', 'Consegues escolher um ciclo e evitar repetições infinitas.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000022', 'a1000000-0000-4000-8000-000000000003', 6, 'Funções e decomposição', 'Agrupa passos que resolvem uma tarefa numa função. Identifica os dados que entram, o resultado que sai e quando reutilizar a função.', 'Consegues dividir um problema em funções pequenas e reutilizáveis.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000023', 'a1000000-0000-4000-8000-000000000003', 7, 'Listas e percorrer dados', 'Organiza vários valores numa lista. Percorre os elementos para procurar, contar ou calcular um resultado.', 'Consegues usar listas para trabalhar com conjuntos de dados.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000024', 'a1000000-0000-4000-8000-000000000003', 8, 'Projecto: resolver um problema real', 'Escolhe uma tarefa simples, como calcular despesas semanais ou organizar uma lista de tarefas. Escreve o algoritmo, testa casos diferentes e explica as decisões.', 'Entregas um algoritmo testado e pronto para implementar numa linguagem.', NULL, 150, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
