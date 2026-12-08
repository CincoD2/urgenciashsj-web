CREATE TABLE "QuizQuestion" (
  "id" TEXT NOT NULL, "year" INTEGER NOT NULL, "number" TEXT NOT NULL,
  "topic" TEXT NOT NULL, "category" TEXT NOT NULL, "payload" JSONB NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true, CONSTRAINT "QuizQuestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizQuestion_enabled_category_topic_idx" ON "QuizQuestion"("enabled", "category", "topic");
CREATE TABLE "QuizImage" (
  "id" TEXT NOT NULL, "mime" TEXT NOT NULL, "data" BYTEA NOT NULL, CONSTRAINT "QuizImage_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "QuizVisitor" (
  "id" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizVisitor_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "QuizGame" (
  "id" TEXT NOT NULL, "visitorId" TEXT NOT NULL, "state" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuizGame_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizGame_visitorId_updatedAt_idx" ON "QuizGame"("visitorId", "updatedAt");
ALTER TABLE "QuizGame" ADD CONSTRAINT "QuizGame_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "QuizVisitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizHistory" (
  "visitorId" TEXT NOT NULL, "questionId" TEXT NOT NULL, "views" INTEGER NOT NULL DEFAULT 0,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizHistory_pkey" PRIMARY KEY ("visitorId", "questionId")
);
ALTER TABLE "QuizHistory" ADD CONSTRAINT "QuizHistory_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "QuizVisitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizRateBucket" (
  "id" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 1, "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuizRateBucket_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizRateBucket_expiresAt_idx" ON "QuizRateBucket"("expiresAt");
