"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { currencySymbol } from "@/lib/currency";
import { EXPENSE_CATEGORIES } from "@/lib/expenseCategories";
import { input, button, label as labelClass, card } from "@/lib/ui";

type Member = { id: string; name: string };

export function ExpenseForm({
  propertyId,
  members,
  currency,
}: {
  propertyId: string;
  members: Member[];
  currency: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState("");
  const [paidById, setPaidById] = useState(members[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/properties/${propertyId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, amount: Number(amount), category, note, paidById }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to log expense");
      return;
    }
    setAmount("");
    setNote("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-3`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <label className={labelClass}>
          Date
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={input} />
        </label>
        <label className={labelClass}>
          Amount ({currencySymbol(currency)})
          <input
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={input}
          />
        </label>
        <label className={labelClass}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Paid by
          <select required value={paidById} onChange={(e) => setPaidById(e.target.value)} className={input}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className={`${labelClass} col-span-2 sm:col-span-3 lg:col-span-1`}>
          Note (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} className={input} />
        </label>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <button type="submit" disabled={saving} className={`${button.primary} self-start`}>
        {saving ? "Adding..." : "Log expense"}
      </button>
    </form>
  );
}
