import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { computeAmortizationState, buildBalanceSeries } from "@/lib/amortization";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const mortgage = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    if (!mortgage) {
      return NextResponse.json({ mortgage: null });
    }

    const [payments, paymentChanges] = await Promise.all([
      prisma.mortgagePayment.findMany({
        where: { mortgageId: mortgage.id },
      }),
      prisma.monthlyPaymentChange.findMany({
        where: { mortgageId: mortgage.id },
      }),
    ]);

    const terms = {
      originalPrincipal: mortgage.originalPrincipal,
      annualInterestRate: mortgage.annualInterestRate,
      termMonths: mortgage.termMonths,
      startDate: mortgage.startDate,
    };
    const paymentChangeInputs = paymentChanges.map((c) => ({
      effectiveDate: c.effectiveDate,
      newMonthlyPayment: c.newMonthlyPayment,
    }));

    const state = computeAmortizationState(terms, payments, paymentChangeInputs);
    const series = buildBalanceSeries(terms, payments, paymentChangeInputs);

    const [paymentTotalsRaw, depositTotalsRaw] = await Promise.all([
      prisma.mortgagePayment.groupBy({
        by: ["paidById"],
        where: { mortgageId: mortgage.id },
        _sum: { amount: true },
      }),
      prisma.depositContribution.groupBy({
        by: ["paidById"],
        where: { mortgageId: mortgage.id },
        _sum: { amount: true },
      }),
    ]);

    const combinedTotalsByUser = new Map<string, number>();
    for (const t of paymentTotalsRaw) {
      combinedTotalsByUser.set(t.paidById, (combinedTotalsByUser.get(t.paidById) ?? 0) + (t._sum.amount ?? 0));
    }
    for (const t of depositTotalsRaw) {
      combinedTotalsByUser.set(t.paidById, (combinedTotalsByUser.get(t.paidById) ?? 0) + (t._sum.amount ?? 0));
    }

    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(combinedTotalsByUser.keys()) } },
      select: { id: true, name: true },
    });
    const userNameById = new Map(users.map((u) => [u.id, u.name]));
    const contributionTotals = Array.from(combinedTotalsByUser.entries()).map(([userId, total]) => ({
      userId,
      name: userNameById.get(userId) ?? "Unknown",
      total,
    }));

    return NextResponse.json({
      mortgage,
      state,
      series,
      contributionTotals,
    });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
