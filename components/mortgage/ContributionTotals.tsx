import { formatCurrency } from "@/lib/currency";

type Totals = { userId: string; name: string; total: number }[];

export function ContributionTotals({ totals, currency }: { totals: Totals; currency: string }) {
  if (totals.length === 0) {
    return <p className="text-sm text-muted">No contributions logged yet.</p>;
  }

  const max = Math.max(...totals.map((t) => t.total));

  return (
    <div className="flex flex-col gap-3">
      {totals
        .slice()
        .sort((a, b) => b.total - a.total)
        .map((t) => (
          <div key={t.userId} className="flex items-center gap-3">
            <span className="w-20 shrink-0 truncate text-sm text-secondary sm:w-24">{t.name}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-background">
              <div
                className="h-2.5 rounded-full bg-[var(--chart-series-1)] transition-all"
                style={{ width: `${max > 0 ? (t.total / max) * 100 : 0}%` }}
              />
            </div>
            <span className="w-20 shrink-0 text-right text-sm font-medium text-primary sm:w-24">
              {formatCurrency(t.total, currency)}
            </span>
          </div>
        ))}
    </div>
  );
}
