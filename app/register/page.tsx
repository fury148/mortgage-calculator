"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { input, button, label as labelClass } from "@/lib/ui";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledCode = searchParams.get("code") ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"create" | "join">(prefilledCode ? "join" : "create");
  const [householdName, setHouseholdName] = useState("");
  const [inviteCode, setInviteCode] = useState(prefilledCode);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password,
        householdMode: mode,
        householdName: mode === "create" ? householdName : undefined,
        inviteCode: mode === "join" ? inviteCode : undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Registration failed");
      setLoading(false);
      return;
    }

    const result = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError("Account created, but login failed. Try logging in manually.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-background">
            M
          </span>
          <div>
            <h1 className="text-xl font-semibold text-primary">Create an account</h1>
            <p className="mt-1 text-sm text-secondary">Start tracking your household&apos;s mortgage</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className={labelClass}>
              Name
              <input required value={name} onChange={(e) => setName(e.target.value)} className={input} />
            </label>
            <label className={labelClass}>
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
              />
            </label>
            <label className={labelClass}>
              Password
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </label>

            <div className="grid grid-cols-2 gap-1 rounded-lg border border-border-strong bg-background p-1">
              <button
                type="button"
                onClick={() => setMode("create")}
                className={`rounded-md py-1.5 text-sm font-medium transition ${
                  mode === "create" ? "bg-surface text-primary shadow-subtle" : "text-secondary"
                }`}
              >
                Create household
              </button>
              <button
                type="button"
                onClick={() => setMode("join")}
                className={`rounded-md py-1.5 text-sm font-medium transition ${
                  mode === "join" ? "bg-surface text-primary shadow-subtle" : "text-secondary"
                }`}
              >
                Join household
              </button>
            </div>

            {mode === "create" ? (
              <label className={labelClass}>
                Household name
                <input
                  required
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="e.g. Smith Family"
                  className={input}
                />
              </label>
            ) : (
              <label className={labelClass}>
                Invite code
                <input required value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} className={input} />
              </label>
            )}

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <button type="submit" disabled={loading} className={button.primary}>
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm text-secondary">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
