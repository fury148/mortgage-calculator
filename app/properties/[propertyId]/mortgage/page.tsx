import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId } from "@/lib/authz";
import { computeAmortizationState, buildBalanceSeries } from "@/lib/amortization";
import { MortgageSummaryPanel } from "@/components/mortgage/MortgageSummaryPanel";
import { PayoffChart } from "@/components/mortgage/PayoffChart";
import { ContributionTotals } from "@/components/mortgage/ContributionTotals";
import { ContributionPieChart } from "@/components/mortgage/ContributionPieChart";
import { PaymentForm } from "@/components/mortgage/PaymentForm";
import { PaymentLogTable } from "@/components/mortgage/PaymentLogTable";
import { DepositForm } from "@/components/mortgage/DepositForm";
import { DepositLogTable } from "@/components/mortgage/DepositLogTable";
import { PaymentChangeForm } from "@/components/mortgage/PaymentChangeForm";
import { PaymentChangeLogTable } from "@/components/mortgage/PaymentChangeLogTable";
import { card, sectionTitle, button } from "@/lib/ui";
import { PlusIcon, HomeIcon } from "@/components/icons";

export default async function MortgageTabPage({
  params,
}: {
  params: { propertyId: string };
}) {
  const { propertyId } = params;
  const { householdId } = await requireHouseholdId();

  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { currency: true },
  });
  const currency = household?.currency ?? "USD";

  const mortgage = await prisma.mortgage.findUnique({ where: { propertyId } });

  if (!mortgage) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-background text-muted">
          <HomeIcon className="h-6 w-6" />
        </span>
        <p className="text-secondary">No mortgage set up for this property yet.</p>
        <Link href={`/properties/${propertyId}/mortgage/edit`} className={`${button.primary} mt-1`}>
          <PlusIcon className="h-4 w-4" />
          Set up mortgage
        </Link>
      </div>
    );
  }

  const [payments, deposits, paymentChanges, members] = await Promise.all([
    prisma.mortgagePayment.findMany({
      where: { mortgageId: mortgage.id },
      include: { paidBy: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.depositContribution.findMany({
      where: { mortgageId: mortgage.id },
      include: { paidBy: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.monthlyPaymentChange.findMany({
      where: { mortgageId: mortgage.id },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.householdMember.findMany({
      where: { householdId },
      include: { user: { select: { id: true, name: true } } },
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

  const userNameById = new Map(members.map((m) => [m.user.id, m.user.name]));
  const combinedTotalsByUser = new Map<string, number>();
  for (const t of paymentTotalsRaw) {
    combinedTotalsByUser.set(t.paidById, (combinedTotalsByUser.get(t.paidById) ?? 0) + (t._sum.amount ?? 0));
  }
  for (const t of depositTotalsRaw) {
    combinedTotalsByUser.set(t.paidById, (combinedTotalsByUser.get(t.paidById) ?? 0) + (t._sum.amount ?? 0));
  }
  const contributionTotals = Array.from(combinedTotalsByUser.entries()).map(([userId, total]) => ({
    userId,
    name: userNameById.get(userId) ?? "Unknown",
    total,
  }));

  const pieSlices = [
    ...contributionTotals.map((t) => ({ name: t.name, value: t.total })),
    { name: "Remaining balance", value: state.currentBalance, isRemaining: true },
  ];

  const totalDeposits = deposits.reduce((sum, d) => sum + d.amount, 0);
  const totalHouseCost = mortgage.originalPrincipal + totalDeposits;

  return (
    <div className="flex flex-col gap-6">
      <section className={card}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={sectionTitle}>Mortgage summary</h2>
          <Link href={`/properties/${propertyId}/mortgage/edit`} className="text-sm font-medium text-accent hover:underline">
            Edit terms
          </Link>
        </div>
        <MortgageSummaryPanel
          originalPrincipal={mortgage.originalPrincipal}
          annualInterestRate={mortgage.annualInterestRate}
          termMonths={mortgage.termMonths}
          startDate={mortgage.startDate.toISOString()}
          standardMonthlyPayment={state.standardMonthlyPayment}
          currentStandardMonthlyPayment={state.currentStandardMonthlyPayment}
          currentBalance={state.currentBalance}
          projectedPayoffDate={state.projectedPayoffDate.toISOString()}
          isPaidOff={state.isPaidOff}
          totalDeposits={totalDeposits}
          totalHouseCost={totalHouseCost}
          currency={currency}
        />
      </section>

      <section>
        <h2 className={`${sectionTitle} mb-3`}>Balance over time</h2>
        <PayoffChart
          series={series.map((p) => ({ date: p.date.toISOString(), balance: p.balance, projected: p.projected }))}
          currency={currency}
        />
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className={card}>
          <h2 className={sectionTitle}>Contributions by person</h2>
          <p className="mb-4 mt-1 text-sm text-secondary">Deposit + mortgage payments combined.</p>
          <ContributionTotals totals={contributionTotals} currency={currency} />
        </section>

        <section>
          <h2 className={`${sectionTitle} mb-3`}>Who&apos;s paid what</h2>
          <ContributionPieChart slices={pieSlices} currency={currency} />
        </section>
      </div>

      <section>
        <h2 className={`${sectionTitle} mb-3`}>Deposit contributions</h2>
        <div className="mb-4">
          <DepositForm propertyId={propertyId} members={members.map((m) => m.user)} currency={currency} />
        </div>
        <DepositLogTable
          propertyId={propertyId}
          currency={currency}
          members={members.map((m) => m.user)}
          deposits={deposits.map((d) => ({
            id: d.id,
            date: d.date.toISOString(),
            amount: d.amount,
            note: d.note,
            paidBy: d.paidBy,
          }))}
        />
      </section>

      <section>
        <h2 className={`${sectionTitle} mb-1`}>Monthly payment changes</h2>
        <p className="mb-3 text-sm text-secondary">
          Log it here if your lender recalculates a lower monthly payment after an overpayment
          (keeping the original term) instead of shortening the term.
        </p>
        <div className="mb-4">
          <PaymentChangeForm
            propertyId={propertyId}
            currency={currency}
            currentMonthlyPayment={state.currentStandardMonthlyPayment}
          />
        </div>
        <PaymentChangeLogTable
          propertyId={propertyId}
          currency={currency}
          paymentChanges={paymentChanges.map((c) => ({
            id: c.id,
            effectiveDate: c.effectiveDate.toISOString(),
            previousMonthlyPayment: c.previousMonthlyPayment,
            newMonthlyPayment: c.newMonthlyPayment,
            note: c.note,
          }))}
        />
      </section>

      <section>
        <h2 className={`${sectionTitle} mb-3`}>Payment log</h2>
        <div className="mb-4">
          <PaymentForm propertyId={propertyId} members={members.map((m) => m.user)} currency={currency} />
        </div>
        <PaymentLogTable
          propertyId={propertyId}
          currency={currency}
          members={members.map((m) => m.user)}
          payments={payments.map((p) => ({
            id: p.id,
            date: p.date.toISOString(),
            amount: p.amount,
            note: p.note,
            paidBy: p.paidBy,
          }))}
        />
      </section>
    </div>
  );
}
