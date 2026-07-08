"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { CURRENCIES } from "@/lib/currency";
import type { ImportSummary } from "@/lib/importExport";
import { card, sectionTitle, input as inputClass, select as selectClass, button } from "@/lib/ui";
import { CheckIcon } from "@/components/icons";

type Member = {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
};

type HouseholdData = {
  id: string;
  name: string;
  inviteCode: string;
  currency: string;
  members: Member[];
};

export default function HouseholdPage() {
  const { data: session } = useSession();
  const [household, setHousehold] = useState<HouseholdData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [currency, setCurrency] = useState("USD");
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [currencySaved, setCurrencySaved] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/household");
    const data = await res.json();
    setHousehold(data.household);
    setCurrency(data.household.currency);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const myMembership = household?.members.find((m) => m.user.id === session?.user?.id);
  const isOwner = myMembership?.role === "owner";
  const inviteLink =
    typeof window !== "undefined" && household
      ? `${window.location.origin}/join?code=${household.inviteCode}`
      : "";

  async function handleRegenerate() {
    setRegenerating(true);
    const res = await fetch("/api/household/invite/regenerate", { method: "POST" });
    setRegenerating(false);
    if (res.ok) {
      load();
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCurrencyChange(next: string) {
    setCurrency(next);
    setSavingCurrency(true);
    setCurrencySaved(false);
    const res = await fetch("/api/household", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: next }),
    });
    setSavingCurrency(false);
    if (res.ok) {
      setCurrencySaved(true);
      setTimeout(() => setCurrencySaved(false), 2000);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResult(null);
    setImportError(null);

    const text = await file.text();
    const res = await fetch("/api/household/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: text,
    });
    const data = await res.json();
    setImporting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!res.ok) {
      setImportError(data.error ?? "Import failed");
      return;
    }
    setImportResult(data);
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted">Loading…</div>
    );
  }
  if (!household) return <p className="text-sm text-muted">No household found.</p>;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-2xl font-semibold tracking-tight text-primary">{household.name}</h1>

      <section className={card}>
        <h2 className={sectionTitle}>Members</h2>
        <ul className="mt-3 divide-y divide-border">
          {household.members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate font-medium text-primary">{m.user.name}</p>
                <p className="truncate text-sm text-muted">{m.user.email}</p>
              </div>
              <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize text-secondary">
                {m.role}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>Currency</h2>
        <p className="mt-1 text-sm text-secondary">
          Used everywhere money is shown across your household&apos;s properties.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <select
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            disabled={savingCurrency}
            className={`${selectClass} max-w-xs`}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.label}
              </option>
            ))}
          </select>
          {currencySaved && (
            <span className="flex items-center gap-1 text-sm text-secondary">
              <CheckIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Saved
            </span>
          )}
        </div>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>Import &amp; export</h2>
        <p className="mt-1 text-sm text-secondary">
          Export a backup of all your household&apos;s properties, mortgages, and logs as a file. Import
          adds the properties from a file into this household — it never deletes or overwrites existing
          data. Contributions are matched to household members by name.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <a href="/api/household/export" className={button.secondary}>
            Export data
          </a>
          <label className={`${button.secondary} cursor-pointer`}>
            {importing ? "Importing..." : "Import data"}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>
        {importError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{importError}</p>}
        {importResult && (
          <div className="mt-3 rounded-xl border border-border bg-background p-3 text-sm">
            <p className="mb-1 font-medium text-primary">Import complete</p>
            <ul className="space-y-0.5 text-secondary">
              <li>
                {importResult.propertiesImported} propert{importResult.propertiesImported === 1 ? "y" : "ies"}
              </li>
              <li>{importResult.depositsImported} deposit contribution{importResult.depositsImported === 1 ? "" : "s"}</li>
              <li>{importResult.paymentsImported} mortgage payment{importResult.paymentsImported === 1 ? "" : "s"}</li>
              <li>
                {importResult.paymentChangesImported} monthly payment change
                {importResult.paymentChangesImported === 1 ? "" : "s"}
              </li>
              <li>{importResult.rentPaymentsImported} rent payment{importResult.rentPaymentsImported === 1 ? "" : "s"}</li>
              <li>{importResult.expensesImported} expense{importResult.expensesImported === 1 ? "" : "s"}</li>
              {importResult.skippedUnmatchedPayer > 0 && (
                <li className="text-amber-600 dark:text-amber-400">
                  {importResult.skippedUnmatchedPayer} entries skipped — payer name didn&apos;t match a
                  current household member
                </li>
              )}
            </ul>
            <Link href="/dashboard" className="mt-2 inline-block text-sm font-medium text-accent hover:underline">
              View properties
            </Link>
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>Invite others</h2>
        <p className="mt-1 text-sm text-secondary">Share this link so others can join your household:</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input readOnly value={inviteLink} className={`${inputClass} sm:flex-1`} />
          <button onClick={handleCopy} className={button.secondary}>
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        {isOwner && (
          <button onClick={handleRegenerate} disabled={regenerating} className="mt-3 text-sm font-medium text-accent disabled:opacity-50">
            {regenerating ? "Regenerating..." : "Regenerate invite code"}
          </button>
        )}
      </section>
    </div>
  );
}
