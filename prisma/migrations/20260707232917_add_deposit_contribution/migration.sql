-- CreateTable
CREATE TABLE "DepositContribution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mortgageId" TEXT NOT NULL,
    "paidById" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "amount" REAL NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DepositContribution_mortgageId_fkey" FOREIGN KEY ("mortgageId") REFERENCES "Mortgage" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DepositContribution_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
