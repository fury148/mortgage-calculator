"use client";

import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { isSupportedCurrency } from "@/lib/currency";
import { formatDate, LOCALE } from "@/lib/format";

type SeriesPoint = { date: string; balance: number; projected: boolean };

function formatAxisCurrency(value: number, currency: string) {
  return value.toLocaleString(LOCALE, {
    style: "currency",
    currency: isSupportedCurrency(currency) ? currency : "USD",
    maximumFractionDigits: 0,
  });
}

function formatMonthYear(iso: string) {
  return formatDate(iso, { month: "short", year: "numeric" });
}

export function PayoffChart({ series, currency }: { series: SeriesPoint[]; currency: string }) {
  // Split into two data keys so the historical segment renders solid and the
  // projected segment renders dashed, while sharing one x-axis / hover surface.
  const transitionIndex = series.findIndex((p) => p.projected);
  const chartData = series.map((p, i) => ({
    date: p.date,
    historical: !p.projected || i === transitionIndex ? p.balance : undefined,
    projected: p.projected || i === transitionIndex - 1 ? p.balance : undefined,
  }));

  return (
    <div className="h-64 w-full rounded-2xl border border-border bg-surface p-2 shadow-subtle sm:h-72 sm:p-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid
            stroke="var(--chart-gridline)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatMonthYear}
            stroke="var(--chart-baseline)"
            tick={{ fill: "var(--chart-muted)", fontSize: 12 }}
            minTickGap={40}
          />
          <YAxis
            tickFormatter={(v) => formatAxisCurrency(v, currency)}
            stroke="var(--chart-baseline)"
            tick={{ fill: "var(--chart-muted)", fontSize: 12 }}
            width={70}
          />
          <Tooltip
            formatter={(value) => formatAxisCurrency(Number(value), currency)}
            labelFormatter={(label) => formatMonthYear(String(label))}
            contentStyle={{
              background: "var(--chart-surface)",
              border: "1px solid var(--chart-gridline)",
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="historical"
            name="Balance"
            stroke="var(--chart-series-1)"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="projected"
            name="Projected"
            stroke="var(--chart-series-1)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
