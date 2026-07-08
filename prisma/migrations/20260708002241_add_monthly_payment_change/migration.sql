-- CreateTable
CREATE TABLE "MonthlyPaymentChange" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mortgageId" TEXT NOT NULL,
    "effectiveDate" DATETIME NOT NULL,
    "previousMonthlyPayment" REAL NOT NULL,
    "newMonthlyPayment" REAL NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MonthlyPaymentChange_mortgageId_fkey" FOREIGN KEY ("mortgageId") REFERENCES "Mortgage" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
