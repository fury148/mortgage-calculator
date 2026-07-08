"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/currency";

export type PieSlice = { name: string; value: number; isRemaining?: boolean };

const SERIES_COLORS = [
  "var(--chart-series-1)",
  "var(--chart-series-2)",
  "var(--chart-series-3)",
  "var(--chart-series-4)",
  "var(--chart-series-5)",
];

const RADIAN = Math.PI / 180;

type LabelProps = {
  cx?: number;
  cy?: number;
  midAngle?: number;
  outerRadius?: number;
  percent?: number;
  name?: string;
};

function renderSliceLabel({ cx = 0, cy = 0, midAngle = 0, outerRadius = 0, percent = 0, name = "" }: LabelProps) {
  const radius = outerRadius + 18;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={12}
      fill="var(--chart-text-secondary)"
    >
      {`${name} ${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export function ContributionPieChart({ slices, currency }: { slices: PieSlice[]; currency: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  let colorIndex = 0;
  const colored = slices.map((s) => {
    const color = s.isRemaining ? "var(--chart-remaining)" : SERIES_COLORS[colorIndex++ % SERIES_COLORS.length];
    return { ...s, color };
  });

  if (total <= 0) {
    return <p className="text-sm text-muted">Nothing to show yet.</p>;
  }

  return (
    <div className="h-72 w-full rounded-2xl border border-border bg-surface p-2 shadow-subtle sm:h-80 sm:p-3">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 20, right: 36, bottom: 4, left: 36 }}>
          <Pie
            data={colored}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={78}
            paddingAngle={2}
            isAnimationActive={false}
            label={renderSliceLabel}
            labelLine={{ stroke: "var(--chart-baseline)" }}
          >
            {colored.map((s) => (
              <Cell key={s.name} fill={s.color} stroke="var(--chart-surface)" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatCurrency(Number(value), currency)}
            contentStyle={{
              background: "var(--chart-surface)",
              border: "1px solid var(--chart-gridline)",
              fontSize: 12,
            }}
          />
          <Legend
            verticalAlign="bottom"
            wrapperStyle={{ fontSize: 12, color: "var(--chart-text-secondary)" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
