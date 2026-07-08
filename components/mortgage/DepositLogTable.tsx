"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/format";
import { card, input as inputClass, button } from "@/lib/ui";
import { PencilIcon, TrashIcon } from "@/components/icons";

type Deposit = {
  id: string;
  date: string;
  amount: number;
  note: string | null;
  paidBy: { id: string; name: string };
};

type Member = { id: string; name: string };

export function DepositLogTable({
  propertyId,
  deposits,
  currency,
  members,
}: {
  propertyId: string;
  deposits: Deposit[];
  currency: string;
  members: Member[];
}) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editDate, setEditDate] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editPaidById, setEditPaidById] = useState("");
  const [editNote, setEditNote] = useState("");

  function startEdit(d: Deposit) {
    setEditingId(d.id);
    setEditDate(d.date.slice(0, 10));
    setEditAmount(String(d.amount));
    setEditPaidById(d.paidBy.id);
    setEditNote(d.note ?? "");
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSave(id: string) {
    setSaving(true);
    const res = await fetch(`/api/properties/${propertyId}/mortgage/deposits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: editDate,
        amount: Number(editAmount),
        paidById: editPaidById,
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
    await fetch(`/api/properties/${propertyId}/mortgage/deposits/${id}`, { method: "DELETE" });
    setDeletingId(null);
    router.refresh();
  }

  if (deposits.length === 0) {
    return <p className="text-sm text-muted">No deposit contributions logged yet.</p>;
  }

  return (
    <>
      {/* Mobile: stacked cards */}
      <div className="flex flex-col gap-3 sm:hidden">
        {deposits.map((d) =>
          editingId === d.id ? (
            <div key={d.id} className={`${card} flex flex-col gap-2`}>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className={inputClass} />
                <input
                  type="number"
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className={inputClass}
                />
              </div>
              <select value={editPaidById} onChange={(e) => setEditPaidById(e.target.value)} className={inputClass}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Note" className={inputClass} />
              <div className="flex gap-2">
                <button onClick={() => handleSave(d.id)} disabled={saving} className={button.primary}>
                  Save
                </button>
                <button onClick={cancelEdit} className={button.secondary}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div key={d.id} className={card}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-primary">{formatCurrency(d.amount, currency)}</p>
                  <p className="text-sm text-muted">{formatDate(d.date)}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-secondary">
                  {d.paidBy.name}
                </span>
              </div>
              {d.note && <p className="mt-2 text-sm text-secondary">{d.note}</p>}
              <div className="mt-3 flex items-center gap-4 border-t border-border pt-2.5">
                <button onClick={() => startEdit(d)} className="flex items-center gap-1 text-sm font-medium text-secondary">
                  <PencilIcon className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDelete(d.id)}
                  disabled={deletingId === d.id}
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
        <table className="w-full min-w-[500px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Paid by</th>
              <th className="px-4 py-3 font-medium">Note</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {deposits.map((d) =>
              editingId === d.id ? (
                <tr key={d.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">
                    <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className={inputClass} />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className={inputClass}
                    />
                  </td>
                  <td className="px-4 py-2">
                    <select value={editPaidById} onChange={(e) => setEditPaidById(e.target.value)} className={inputClass}>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <input value={editNote} onChange={(e) => setEditNote(e.target.value)} className={inputClass} />
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button onClick={() => handleSave(d.id)} disabled={saving} className="mr-3 text-sm font-medium text-accent disabled:opacity-50">
                      Save
                    </button>
                    <button onClick={cancelEdit} className="text-sm font-medium text-muted">
                      Cancel
                    </button>
                  </td>
                </tr>
              ) : (
                <tr key={d.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2.5 text-secondary">{formatDate(d.date)}</td>
                  <td className="px-4 py-2.5 font-medium text-primary">{formatCurrency(d.amount, currency)}</td>
                  <td className="px-4 py-2.5 text-secondary">{d.paidBy.name}</td>
                  <td className="px-4 py-2.5 text-secondary">{d.note}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button onClick={() => startEdit(d)} className="mr-3 text-muted hover:text-primary">
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(d.id)}
                      disabled={deletingId === d.id}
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
