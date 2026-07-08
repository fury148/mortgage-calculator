"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/format";
import { card, input as inputClass, button } from "@/lib/ui";
import { PencilIcon, TrashIcon } from "@/components/icons";

type PaymentChange = {
  id: string;
  effectiveDate: string;
  previousMonthlyPayment: number;
  newMonthlyPayment: number;
  note: string | null;
};

export function PaymentChangeLogTable({
  propertyId,
  paymentChanges,
  currency,
}: {
  propertyId: string;
  paymentChanges: PaymentChange[];
  currency: string;
}) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editEffectiveDate, setEditEffectiveDate] = useState("");
  const [editPrevious, setEditPrevious] = useState("");
  const [editNew, setEditNew] = useState("");
  const [editNote, setEditNote] = useState("");

  function startEdit(c: PaymentChange) {
    setEditingId(c.id);
    setEditEffectiveDate(c.effectiveDate.slice(0, 10));
    setEditPrevious(String(c.previousMonthlyPayment));
    setEditNew(String(c.newMonthlyPayment));
    setEditNote(c.note ?? "");
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSave(id: string) {
    setSaving(true);
    const res = await fetch(`/api/properties/${propertyId}/mortgage/payment-changes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        effectiveDate: editEffectiveDate,
        previousMonthlyPayment: Number(editPrevious),
        newMonthlyPayment: Number(editNew),
        note: editNote,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setEditingId(null);
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    await fetch(`/api/properties/${propertyId}/mortgage/payment-changes/${id}`, { method: "DELETE" });
    setDeletingId(null);
    router.refresh();
  }

  if (paymentChanges.length === 0) {
    return (
      <p className="text-sm text-muted">
        No payment changes logged yet — the standard monthly payment is calculated from your original
        mortgage terms.
      </p>
    );
  }

  const editFields = (
    <>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="date"
          value={editEffectiveDate}
          onChange={(e) => setEditEffectiveDate(e.target.value)}
          className={inputClass}
        />
        <input type="number" step="0.01" value={editPrevious} onChange={(e) => setEditPrevious(e.target.value)} className={inputClass} />
      </div>
      <input type="number" step="0.01" value={editNew} onChange={(e) => setEditNew(e.target.value)} className={inputClass} />
      <input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Note" className={inputClass} />
    </>
  );

  return (
    <>
      {/* Mobile: stacked cards */}
      <div className="flex flex-col gap-3 sm:hidden">
        {paymentChanges.map((c) =>
          editingId === c.id ? (
            <div key={c.id} className={`${card} flex flex-col gap-2`}>
              {editFields}
              <div className="flex gap-2">
                <button onClick={() => handleSave(c.id)} disabled={saving} className={button.primary}>
                  Save
                </button>
                <button onClick={cancelEdit} className={button.secondary}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div key={c.id} className={card}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-primary">{formatCurrency(c.newMonthlyPayment, currency)}</p>
                  <p className="text-sm text-muted">
                    was <span className="line-through">{formatCurrency(c.previousMonthlyPayment, currency)}</span>
                  </p>
                </div>
                <span className="shrink-0 text-sm text-muted">{formatDate(c.effectiveDate)}</span>
              </div>
              {c.note && <p className="mt-2 text-sm text-secondary">{c.note}</p>}
              <div className="mt-3 flex items-center gap-4 border-t border-border pt-2.5">
                <button onClick={() => startEdit(c)} className="flex items-center gap-1 text-sm font-medium text-secondary">
                  <PencilIcon className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  disabled={deletingId === c.id}
                  className="flex items-center gap-1 text-sm font-medium text-muted disabled:opacity-50"
                >
                  <TrashIcon className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {/* Desktop: table */}
      <div className={`hidden overflow-x-auto sm:block ${card} !p-0`}>
        <table className="w-full min-w-[550px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Effective date</th>
              <th className="px-4 py-3 font-medium">Old payment</th>
              <th className="px-4 py-3 font-medium">New payment</th>
              <th className="px-4 py-3 font-medium">Note</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {paymentChanges.map((c) =>
              editingId === c.id ? (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">
                    <input
                      type="date"
                      value={editEffectiveDate}
                      onChange={(e) => setEditEffectiveDate(e.target.value)}
                      className={inputClass}
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={editPrevious}
                      onChange={(e) => setEditPrevious(e.target.value)}
                      className={inputClass}
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input type="number" step="0.01" value={editNew} onChange={(e) => setEditNew(e.target.value)} className={inputClass} />
                  </td>
                  <td className="px-4 py-2">
                    <input value={editNote} onChange={(e) => setEditNote(e.target.value)} className={inputClass} />
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button onClick={() => handleSave(c.id)} disabled={saving} className="mr-3 text-sm font-medium text-accent disabled:opacity-50">
                      Save
                    </button>
                    <button onClick={cancelEdit} className="text-sm font-medium text-muted">
                      Cancel
                    </button>
                  </td>
                </tr>
              ) : (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2.5 text-secondary">{formatDate(c.effectiveDate)}</td>
                  <td className="px-4 py-2.5 text-muted line-through">
                    {formatCurrency(c.previousMonthlyPayment, currency)}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-primary">{formatCurrency(c.newMonthlyPayment, currency)}</td>
                  <td className="px-4 py-2.5 text-secondary">{c.note}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button onClick={() => startEdit(c)} className="mr-3 text-muted hover:text-primary">
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      disabled={deletingId === c.id}
                      className="text-muted hover:text-red-600 disabled:opacity-50 dark:hover:text-red-400"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
