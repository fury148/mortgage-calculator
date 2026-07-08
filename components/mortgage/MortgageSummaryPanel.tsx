import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/format";
import { statLabel } from "@/lib/ui";

type Props = {
  originalPrincipal: number;
  annualInterestRate: number;
  termMonths: number;
  startDate: string;
  standardMonthlyPayment: number;
  currentStandardMonthlyPayment: number;
  currentBalance: number;
  projectedPayoffDate: string;
  isPaidOff: boolean;
  totalDeposits: number;
  totalHouseCost: number;
  currency: string;
};

export function MortgageSummaryPanel({
  originalPrincipal,
  annualInterestRate,
  termMonths,
  startDate,
  standardMonthlyPayment,
  currentStandardMonthlyPayment,
  currentBalance,
  projectedPayoffDate,
  isPaidOff,
  totalDeposits,
  totalHouseCost,
  currency,
}: Props) {
  const paymentChanged = Math.abs(currentStandardMonthlyPayment - standardMonthlyPayment) > 0.005;

  const heroStats = [
    { label: "Total house cost", value: formatCurrency(totalHouseCost, currency) },
    { label: "Current balance", value: formatCurrency(currentBalance, currency) },
  ];

  const stats: { label: string; value: string; hint?: string }[] = [
    { label: "Deposit paid", value: formatCurrency(totalDeposits, currency) },
    { label: "Mortgage amount", value: formatCurrency(originalPrincipal, currency) },
    { label: "Interest rate", value: `${(annualInterestRate * 100).toFixed(3)}%` },
    { label: "Term", value: `${termMonths} months` },
    { label: "Start date", value: formatDate(startDate, { year: "numeric", month: "long" }) },
    {
      label: "Monthly payment",
      value: formatCurrency(currentStandardMonthlyPayment, currency),
      hint: paymentChanged
        ? `originally ${formatCurrency(standardMonthlyPayment, currency)}`
        : undefined,
    },
    {
      label: isPaidOff ? "Paid off" : "Projected payoff",
      value: formatDate(projectedPayoffDate, { year: "numeric", month: "long" }),
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 border-b border-border pb-4">
        {heroStats.map((s) => (
          <div key={s.label}>
            <p className={statLabel}>{s.label}</p>
            <p className="mt-0.5 text-2xl font-semibold tracking-tight text-primary">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <p className={statLabel}>{s.label}</p>
            <p className="mt-0.5 font-medium text-primary">{s.value}</p>
            {s.hint && <p className="text-xs text-muted">{s.hint}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
