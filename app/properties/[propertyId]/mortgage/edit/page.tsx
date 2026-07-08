"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { currencySymbol, formatCurrency } from "@/lib/currency";
import { card, input as inputClass, button, label as labelClass } from "@/lib/ui";

type Mortgage = {
  originalPrincipal: number;
  annualInterestRate: number;
  termMonths: number;
  startDate: string;
} | null;

type Deposit = { amount: number };

export default function MortgageEditPage({
  params,
}: {
  params: { propertyId: string };
}) {
  const { propertyId } = params;
  const router = useRouter();

  const [loaded, setLoaded] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [principal, setPrincipal] = useState("");
  const [ratePercent, setRatePercent] = useState("");
  const [termMonths, setTermMonths] = useState("360");
  const [startDate, setStartDate] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [totalDeposits, setTotalDeposits] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/properties/${propertyId}/mortgage`).then((res) => res.json()),
      fetch("/api/household").then((res) => res.json()),
      fetch(`/api/properties/${propertyId}/mortgage/deposits`).then((res) => res.json()),
    ]).then(
      ([mortgageData, householdData, depositsData]: [
        { mortgage: Mortgage },
        { household: { currency: string } },
        { deposits: Deposit[] }
      ]) => {
        if (mortgageData.mortgage) {
          setIsEdit(true);
          setPrincipal(String(mortgageData.mortgage.originalPrincipal));
          setRatePercent(String(mortgageData.mortgage.annualInterestRate * 100));
          setTermMonths(String(mortgageData.mortgage.termMonths));
          setStartDate(mortgageData.mortgage.startDate.slice(0, 10));
        }
        setCurrency(householdData.household.currency);
        setTotalDeposits(depositsData.deposits.reduce((sum, d) => sum + d.amount, 0));
        setLoaded(true);
      }
    );
  }, [propertyId]);

  const totalHouseCost = (Number(principal) || 0) + totalDeposits;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const res = await fetch(`/api/properties/${propertyId}/mortgage`, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originalPrincipal: Number(principal),
        annualInterestRate: Number(ratePercent) / 100,
        termMonths: Number(termMonths),
        startDate,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to save mortgage");
      return;
    }
    router.push(`/properties/${propertyId}/mortgage`);
    router.refresh();
  }

  if (!loaded) {
    return <div className="flex min-h-[30vh] items-center justify-center text-sm text-muted">Loading…</div>;
  }

  return (
    <div className="max-w-sm">
      <h2 className="mb-4 text-lg font-semibold text-primary">
        {isEdit ? "Edit mortgage terms" : "Set up mortgage"}
      </h2>
      <div className={card}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className={labelClass}>
            Original principal ({currencySymbol(currency)})
            <input
              type="number"
              step="0.01"
              required
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className={inputClass}
            />
          </label>
          <p className="rounded-lg bg-background px-3 py-2 text-sm text-secondary">
            Total house cost (mortgage + {formatCurrency(totalDeposits, currency)} deposit):{" "}
            <span className="font-medium text-primary">{formatCurrency(totalHouseCost, currency)}</span>
          </p>
          <label className={labelClass}>
            Annual interest rate (%)
            <input
              type="number"
              step="0.001"
              required
              value={ratePercent}
              onChange={(e) => setRatePercent(e.target.value)}
              placeholder="e.g. 6.25"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Term (months)
            <input
              type="number"
              required
              value={termMonths}
              onChange={(e) => setTermMonths(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Start date
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </label>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button type="submit" disabled={saving} className={button.primary}>
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}
