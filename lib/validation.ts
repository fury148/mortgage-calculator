import { z } from "zod";
import { CURRENCIES } from "@/lib/currency";

const currencyCodes = CURRENCIES.map((c) => c.code) as [string, ...string[]];

export const householdCurrencySchema = z.object({
  currency: z.enum(currencyCodes),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    householdMode: z.enum(["create", "join"]),
    householdName: z.string().trim().max(100).optional(),
    inviteCode: z.string().trim().max(50).optional(),
  })
  .refine(
    (data) =>
      data.householdMode === "create"
        ? !!data.householdName && data.householdName.length > 0
        : !!data.inviteCode && data.inviteCode.length > 0,
    {
      message: "Household name or invite code is required",
      path: ["householdName"],
    }
  );

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const propertySchema = z.object({
  name: z.string().trim().min(1, "Property name is required").max(150),
  address: z.string().trim().max(300).optional().or(z.literal("")),
});

export const mortgageSchema = z.object({
  originalPrincipal: z.coerce.number().positive("Must be a positive amount"),
  annualInterestRate: z.coerce
    .number()
    .min(0, "Rate cannot be negative")
    .max(1, "Enter rate as a decimal, e.g. 0.065 for 6.5%"),
  termMonths: z.coerce.number().int().positive("Must be a positive number of months"),
  startDate: z.coerce.date(),
});

export const mortgagePaymentSchema = z.object({
  date: z.coerce.date(),
  amount: z.coerce.number().positive("Must be a positive amount"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paidById: z.string().min(1, "Select who paid"),
});

export const depositContributionSchema = z.object({
  date: z.coerce.date(),
  amount: z.coerce.number().positive("Must be a positive amount"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paidById: z.string().min(1, "Select who paid"),
});

export const paymentChangeSchema = z.object({
  effectiveDate: z.coerce.date(),
  previousMonthlyPayment: z.coerce.number().positive("Must be a positive amount"),
  newMonthlyPayment: z.coerce.number().positive("Must be a positive amount"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const rentPaymentSchema = z.object({
  date: z.coerce.date(),
  amount: z.coerce.number().positive("Must be a positive amount"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  payerName: z.string().trim().max(150).optional().or(z.literal("")),
});

export const expenseSchema = z.object({
  date: z.coerce.date(),
  amount: z.coerce.number().positive("Must be a positive amount"),
  category: z.string().trim().min(1, "Category is required").max(100),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paidById: z.string().min(1, "Select who paid"),
});
