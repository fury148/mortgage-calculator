"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { currencySymbol } from "@/lib/currency";
import { input, button, label as labelClass, card } from "@/lib/ui";

export function PaymentChangeForm({
  propertyId,
  currency,
  currentMonthlyPayment,
}: {
  propertyId: string;
  currency: string;
  currentMonthlyPayment: number;
}) {
  const router = useRouter();
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [previousMonthlyPayment, setPreviousMonthlyPayment] = useState(
    currentMonthlyPayment.toFixed(2)
  );
  const [newMonthlyPayment, setNewMonthlyPayment] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/properties/${propertyId}/mortgage/payment-changes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        effectiveDate,
        previousMonthlyPayment: Number(previousMonthlyPayment),
        newMonthlyPayment: Number(newMonthlyPayment),
        note,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to log payment change");
      return;
    }
    setNewMonthlyPayment("");
    setNote("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-3`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className={labelClass}>
          Effective date
          <input
            type="date"
            required
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            className={input}
          />
        </label>
        <label className={labelClass}>
          Old payment ({currencySymbol(currency)})
          <input
            type="number"
            step="0.01"
            required
            value={previousMonthlyPayment}
            onChange={(e) => setPreviousMonthlyPayment(e.target.value)}
            className={input}
          />
        </label>
        <label className={labelClass}>
          New payment ({currencySymbol(currency)})
          <input
            type="number"
            step="0.01"
            required
            value={newMonthlyPayment}
            onChange={(e) => setNewMonthlyPayment(e.target.value)}
            className={input}
          />
        </label>
        <label className={`${labelClass} col-span-2 sm:col-span-1`}>
          Note (optional)
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. recalculated after overpayment"
            className={input}
          />
        </label>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <button type="submit" disabled={saving} className={`${button.primary} self-start`}>
        {saving ? "Saving..." : "Log payment change"}
      </button>
    </form>
  );
}
