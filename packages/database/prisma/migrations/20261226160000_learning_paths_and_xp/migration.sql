CREATE TYPE "LearningLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE "XpAction" AS ENUM ('STEP_COMPLETED', 'PROJECT_SUBMITTED');

CREATE TABLE "LearningTrack" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "level" "LearningLevel" NOT NULL DEFAULT 'BEGINNER',
    "durationWeeks" INTEGER NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LearningTrack_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LearningStep" (
    "id" UUID NOT NULL,
    "trackId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(3000) NOT NULL,
    "outcome" VARCHAR(500) NOT NULL,
    "resourceUrl" TEXT,
    "estimatedMinutes" INTEGER NOT NULL,
    "projectRequired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LearningStep_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LearningEnrollment" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "trackId" UUID NOT NULL,
    "currentLevel" "LearningLevel" NOT NULL DEFAULT 'BEGINNER',
    "weeklyHours" INTEGER NOT NULL DEFAULT 3,
    "goal" VARCHAR(500),
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "LearningEnrollment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LearningProgress" (
    "enrollmentId" UUID NOT NULL,
    "stepId" UUID NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearningProgress_pkey" PRIMARY KEY ("enrollmentId", "stepId")
);

CREATE TABLE "LearningSubmission" (
    "id" UUID NOT NULL,
    "enrollmentId" UUID NOT NULL,
    "stepId" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "projectUrl" VARCHAR(2048),
    "postId" UUID,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearningSubmission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "XpEntry" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "action" "XpAction" NOT NULL,
    "sourceId" UUID NOT NULL,
    "points" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "XpEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "LearningTrack_slug_key" ON "LearningTrack"("slug");
CREATE INDEX "LearningTrack_isPublished_category_createdAt_idx" ON "LearningTrack"("isPublished", "category", "createdAt");
CREATE UNIQUE INDEX "LearningStep_trackId_position_key" ON "LearningStep"("trackId", "position");
CREATE INDEX "LearningStep_trackId_position_idx" ON "LearningStep"("trackId", "position");
CREATE UNIQUE INDEX "LearningEnrollment_userId_trackId_key" ON "LearningEnrollment"("userId", "trackId");
CREATE INDEX "LearningEnrollment_userId_startedAt_idx" ON "LearningEnrollment"("userId", "startedAt");
CREATE INDEX "LearningProgress_stepId_completedAt_idx" ON "LearningProgress"("stepId", "completedAt");
CREATE UNIQUE INDEX "LearningSubmission_postId_key" ON "LearningSubmission"("postId");
CREATE UNIQUE INDEX "LearningSubmission_enrollmentId_stepId_key" ON "LearningSubmission"("enrollmentId", "stepId");
CREATE INDEX "LearningSubmission_stepId_submittedAt_idx" ON "LearningSubmission"("stepId", "submittedAt");
CREATE UNIQUE INDEX "XpEntry_userId_action_sourceId_key" ON "XpEntry"("userId", "action", "sourceId");
CREATE INDEX "XpEntry_userId_createdAt_idx" ON "XpEntry"("userId", "createdAt");

ALTER TABLE "LearningTrack" ADD CONSTRAINT "LearningTrack_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearningStep" ADD CONSTRAINT "LearningStep_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "LearningTrack"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningEnrollment" ADD CONSTRAINT "LearningEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningEnrollment" ADD CONSTRAINT "LearningEnrollment_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "LearningTrack"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "LearningEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "LearningStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningSubmission" ADD CONSTRAINT "LearningSubmission_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "LearningEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningSubmission" ADD CONSTRAINT "LearningSubmission_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "LearningStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningSubmission" ADD CONSTRAINT "LearningSubmission_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "XpEntry" ADD CONSTRAINT "XpEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "LearningTrack" ("id", "slug", "title", "description", "category", "level", "durationWeeks", "isPublished", "createdById", "createdAt", "updatedAt") VALUES
('a1000000-0000-4000-8000-000000000001', 'programacao-web-do-zero', 'Programação Web do Zero', 'Constrói uma landing page funcional enquanto aprendes os fundamentos da Web, HTML, CSS, JavaScript e publicação.', 'Programação', 'BEGINNER', 4, true, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a1000000-0000-4000-8000-000000000002', 'fundamentos-de-redes', 'Fundamentos de Redes', 'Aprende endereçamento, equipamentos e serviços de rede através de exercícios e de um projeto de topologia.', 'Redes', 'BEGINNER', 4, true, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "LearningStep" ("id", "trackId", "position", "title", "description", "outcome", "resourceUrl", "estimatedMinutes", "projectRequired", "createdAt", "updatedAt") VALUES
('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 1, 'Como funciona a Web', 'Explora o papel do navegador, do servidor, dos pedidos HTTP e dos ficheiros de um site. Desenha o percurso que acontece quando abres uma página.', 'Consegues explicar como navegador e servidor trocam informação.', NULL, 45, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 2, 'HTML e estrutura semântica', 'Cria uma página com cabeçalho, navegação, conteúdo principal, secções e rodapé. Usa elementos HTML de acordo com a função de cada parte.', 'Tens uma página bem estruturada e legível.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 3, 'CSS, cor e tipografia', 'Aplica uma paleta curta, hierarquia tipográfica, espaçamento e estados de foco. Mantém os estilos organizados em classes reutilizáveis.', 'Consegues transformar a estrutura HTML numa interface coerente.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000001', 4, 'Layouts responsivos', 'Usa Flexbox ou Grid e media queries para adaptar a página a telemóvel e desktop. Verifica os elementos em larguras diferentes.', 'A página adapta-se sem overflow horizontal.', NULL, 90, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000001', 5, 'JavaScript essencial', 'Pratica variáveis, funções, condições, arrays e eventos. Escreve pequenos exemplos antes de os ligar à interface.', 'Consegues resolver uma tarefa simples com funções e condições.', NULL, 90, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000001', 6, 'Interação com a página', 'Liga JavaScript ao DOM para criar uma interação pequena, como menu móvel, formulário com validação ou filtro de cartões.', 'A interface responde a uma ação do utilizador.', NULL, 90, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000001', 7, 'Projeto: landing page', 'Cria uma landing page para um projeto, serviço ou iniciativa local. Inclui uma chamada à ação, conteúdo realista, layout responsivo e pelo menos uma interação.', 'Entrega o link do projeto e explica uma decisão técnica que tomaste.', NULL, 180, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000001', 8, 'Publicação e revisão', 'Publica o projeto num serviço web, testa o link noutra janela e pede feedback a um colega. Regista uma melhoria feita a partir do feedback.', 'Tens um projeto publicado e uma melhoria documentada.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000002', 1, 'Conceitos e modelos de rede', 'Identifica dispositivos finais, switches, routers e meios de transmissão. Desenha uma rede doméstica ou de uma pequena organização.', 'Consegues descrever o percurso básico dos dados numa rede.', NULL, 45, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000002', 2, 'IPv4 e endereçamento', 'Lê endereços IPv4, identifica partes de rede e host e pratica máscara e gateway com exemplos pequenos.', 'Consegues interpretar uma configuração IPv4 básica.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000002', 3, 'Switches, routers e topologias', 'Compara topologias simples e decide onde usar switch, router e ponto de acesso. Desenha a ligação entre dispositivos.', 'Tens uma topologia clara para uma rede pequena.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000012', 'a1000000-0000-4000-8000-000000000002', 4, 'Serviços essenciais', 'Investiga a função de DHCP, DNS e HTTP/HTTPS. Regista o que cada serviço fornece e o que acontece quando falha.', 'Consegues relacionar serviços com a experiência de navegação.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000013', 'a1000000-0000-4000-8000-000000000002', 5, 'Diagnóstico de conectividade', 'Pratica uma sequência de diagnóstico: verificar ligação, endereço, gateway e resolução DNS. Escreve os comandos ou ferramentas usados.', 'Segues uma sequência de diagnóstico reproduzível.', NULL, 75, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000002', 6, 'Segurança básica da rede', 'Mapeia riscos básicos de uma rede pequena e propõe medidas como atualização, palavras-passe fortes, segmentação e controlo de acesso.', 'Consegues justificar medidas simples de proteção.', NULL, 60, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000015', 'a1000000-0000-4000-8000-000000000002', 7, 'Projeto: rede para uma pequena equipa', 'Desenha uma topologia para uma pequena equipa, define a gama de endereços, o gateway e os serviços necessários. Podes usar um simulador ou entregar um diagrama.', 'Entrega o diagrama e justifica as escolhas principais.', NULL, 150, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('a2000000-0000-4000-8000-000000000016', 'a1000000-0000-4000-8000-000000000002', 8, 'Apresentação e revisão', 'Apresenta a solução, recebe uma pergunta ou sugestão de um colega e regista uma melhoria ou uma decisão que mantiveste.', 'Tens uma entrega explicada e revista.', NULL, 45, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
