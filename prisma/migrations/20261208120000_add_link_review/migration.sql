CREATE TABLE "LinkReview" (
  "key" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "note" TEXT NOT NULL DEFAULT '',
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedBy" TEXT NOT NULL,
  CONSTRAINT "LinkReview_pkey" PRIMARY KEY ("key"),
  CONSTRAINT "LinkReview_status_check" CHECK ("status" IN ('pending', 'resolved', 'ignored'))
);
