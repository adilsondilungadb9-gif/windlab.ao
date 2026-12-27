CREATE TABLE "LearningStepStudy" (
    "enrollmentId" UUID NOT NULL,
    "stepId" UUID NOT NULL,
    "studiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearningStepStudy_pkey" PRIMARY KEY ("enrollmentId", "stepId")
);

CREATE INDEX "LearningStepStudy_stepId_studiedAt_idx"
ON "LearningStepStudy"("stepId", "studiedAt");

ALTER TABLE "LearningStepStudy"
ADD CONSTRAINT "LearningStepStudy_enrollmentId_fkey"
FOREIGN KEY ("enrollmentId") REFERENCES "LearningEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LearningStepStudy"
ADD CONSTRAINT "LearningStepStudy_stepId_fkey"
FOREIGN KEY ("stepId") REFERENCES "LearningStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
