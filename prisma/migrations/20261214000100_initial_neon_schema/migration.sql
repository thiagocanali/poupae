CREATE TABLE "Expense" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "amountCents" BIGINT NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "dueDate" DATE NOT NULL,
  "status" VARCHAR(12) NOT NULL DEFAULT 'pending',
  "paidAt" DATE,
  "recurring" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Expense_amountCents_check" CHECK ("amountCents" > 0),
  CONSTRAINT "Expense_status_check" CHECK ("status" IN ('paid', 'pending')),
  CONSTRAINT "Expense_paidAt_check" CHECK (("status" = 'paid' AND "paidAt" IS NOT NULL) OR ("status" = 'pending' AND "paidAt" IS NULL))
);
CREATE INDEX "Expense_userId_dueDate_idx" ON "Expense"("userId", "dueDate");
CREATE INDEX "Expense_userId_status_idx" ON "Expense"("userId", "status");

CREATE TABLE "Income" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "amountCents" BIGINT NOT NULL,
  "receivedAt" DATE NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Income_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Income_amountCents_check" CHECK ("amountCents" > 0)
);
CREATE INDEX "Income_userId_receivedAt_idx" ON "Income"("userId", "receivedAt");

CREATE TABLE "Goal" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "targetCents" BIGINT NOT NULL,
  "currentCents" BIGINT NOT NULL DEFAULT 0,
  "targetDate" DATE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Goal_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Goal_targetCents_check" CHECK ("targetCents" > 0),
  CONSTRAINT "Goal_currentCents_check" CHECK ("currentCents" >= 0)
);
CREATE INDEX "Goal_userId_targetDate_idx" ON "Goal"("userId", "targetDate");

CREATE TABLE "MonthlySnapshot" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "competence" VARCHAR(7) NOT NULL,
  "incomeCents" BIGINT NOT NULL,
  "expenseCents" BIGINT NOT NULL,
  "paidCents" BIGINT NOT NULL,
  "pendingCents" BIGINT NOT NULL,
  "balanceCents" BIGINT NOT NULL,
  "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MonthlySnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MonthlySnapshot_userId_competence_key" ON "MonthlySnapshot"("userId", "competence");
