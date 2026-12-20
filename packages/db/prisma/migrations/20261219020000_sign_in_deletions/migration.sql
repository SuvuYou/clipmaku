-- CreateTable
CREATE TABLE "sign_in_deletions" (
    "firebase_uid" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "next_attempt_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sign_in_deletions_pkey" PRIMARY KEY ("firebase_uid")
);

-- CreateIndex
CREATE INDEX "sign_in_deletions_next_attempt_at_idx" ON "sign_in_deletions"("next_attempt_at");
