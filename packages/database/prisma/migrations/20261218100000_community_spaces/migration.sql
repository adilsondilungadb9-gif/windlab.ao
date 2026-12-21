CREATE TABLE "CommunitySpace" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CommunitySpace_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunitySpace_name_key" ON "CommunitySpace"("name");
