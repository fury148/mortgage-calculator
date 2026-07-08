import { z } from "zod";

export const EXPORT_VERSION = 1;

const paidByEntrySchema = z.object({
  date: z.coerce.date(),
  amount: z.number().positive(),
  note: z.string().nullable().optional(),
  paidByName: z.string().min(1),
});

const paymentChangeEntrySchema = z.object({
  effectiveDate: z.coerce.date(),
  previousMonthlyPayment: z.number().positive(),
  newMonthlyPayment: z.number().positive(),
  note: z.string().nullable().optional(),
});

const rentPaymentEntrySchema = z.object({
  date: z.coerce.date(),
  amount: z.number().positive(),
  note: z.string().nullable().optional(),
  payerName: z.string().nullable().optional(),
});

const expenseEntrySchema = z.object({
  date: z.coerce.date(),
  amount: z.number().positive(),
  category: z.string().min(1),
  note: z.string().nullable().optional(),
  paidByName: z.string().min(1),
});

const mortgageExportSchema = z.object({
  originalPrincipal: z.number().positive(),
  annualInterestRate: z.number().min(0).max(1),
  termMonths: z.number().int().positive(),
  startDate: z.coerce.date(),
  deposits: z.array(paidByEntrySchema).default([]),
  payments: z.array(paidByEntrySchema).default([]),
  paymentChanges: z.array(paymentChangeEntrySchema).default([]),
});

const propertyExportSchema = z.object({
  name: z.string().min(1),
  address: z.string().nullable().optional(),
  mortgage: mortgageExportSchema.nullable().optional(),
  rentPayments: z.array(rentPaymentEntrySchema).default([]),
  expenses: z.array(expenseEntrySchema).default([]),
});

export const householdExportFileSchema = z.object({
  version: z.number(),
  exportedAt: z.string().optional(),
  household: z
    .object({
      name: z.string().optional(),
      currency: z.string().optional(),
    })
    .optional(),
  properties: z.array(propertyExportSchema),
});

export type HouseholdExportFile = z.infer<typeof householdExportFileSchema>;

export type ImportSummary = {
  propertiesImported: number;
  depositsImported: number;
  paymentsImported: number;
  paymentChangesImported: number;
  rentPaymentsImported: number;
  expensesImported: number;
  skippedUnmatchedPayer: number;
};
