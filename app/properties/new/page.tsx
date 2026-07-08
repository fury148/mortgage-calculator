"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { input, button, label as labelClass, card } from "@/lib/ui";

export default function NewPropertyPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, address }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to create property");
      return;
    }
    router.push(`/properties/${data.property.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight text-primary">Add a property</h1>
      <div className={card}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className={labelClass}>
            Name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 123 Main St"
              className={input}
            />
          </label>
          <label className={labelClass}>
            Address (optional)
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={input} />
          </label>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button type="submit" disabled={loading} className={button.primary}>
            {loading ? "Creating..." : "Create property"}
          </button>
        </form>
      </div>
    </div>
  );
}
