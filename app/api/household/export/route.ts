import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, AuthzError } from "@/lib/authz";
import { EXPORT_VERSION } from "@/lib/importExport";

export async function GET() {
  try {
    const { householdId } = await requireHouseholdId();

    const household = await prisma.household.findUnique({ where: { id: householdId } });
    if (!household) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 });
    }

    const properties = await prisma.property.findMany({
      where: { householdId },
      include: {
        mortgage: {
          include: {
            depositContributions: {
              include: { paidBy: { select: { name: true } } },
              orderBy: { date: "asc" },
            },
            payments: {
              include: { paidBy: { select: { name: true } } },
              orderBy: { date: "asc" },
            },
            paymentChanges: { orderBy: { effectiveDate: "asc" } },
          },
        },
        rentPayments: { orderBy: { date: "asc" } },
        expenses: {
          include: { paidBy: { select: { name: true } } },
          orderBy: { date: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const exportData = {
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      household: { name: household.name, currency: household.currency },
      properties: properties.map((p) => ({
        name: p.name,
        address: p.address,
        mortgage: p.mortgage
          ? {
              originalPrincipal: p.mortgage.originalPrincipal,
              annualInterestRate: p.mortgage.annualInterestRate,
              termMonths: p.mortgage.termMonths,
              startDate: p.mortgage.startDate.toISOString(),
              deposits: p.mortgage.depositContributions.map((d) => ({
                date: d.date.toISOString(),
                amount: d.amount,
                note: d.note,
                paidByName: d.paidBy.name,
              })),
              payments: p.mortgage.payments.map((pay) => ({
                date: pay.date.toISOString(),
                amount: pay.amount,
                note: pay.note,
                paidByName: pay.paidBy.name,
              })),
              paymentChanges: p.mortgage.paymentChanges.map((c) => ({
                effectiveDate: c.effectiveDate.toISOString(),
                previousMonthlyPayment: c.previousMonthlyPayment,
                newMonthlyPayment: c.newMonthlyPayment,
                note: c.note,
              })),
            }
          : null,
        rentPayments: p.rentPayments.map((r) => ({
          date: r.date.toISOString(),
          amount: r.amount,
          note: r.note,
          payerName: r.payerName,
        })),
        expenses: p.expenses.map((e) => ({
          date: e.date.toISOString(),
          amount: e.amount,
          category: e.category,
          note: e.note,
          paidByName: e.paidBy.name,
        })),
      })),
    };

    const filename = `mortgage-tracker-export-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
