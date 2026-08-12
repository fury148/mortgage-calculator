"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { signOut, useSession } from "@/app/providers";
import { LogOutIcon } from "@/components/icons";

export function AppNav() {
  const session = useSession();
  const pathname = usePathname();
  const router = useRouter();

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/75">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight text-primary">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-bold text-background">
            M
          </span>
          <span className="hidden sm:inline">Mortgage Tracker</span>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          <Link
            href="/dashboard"
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              isActive("/dashboard") || isActive("/properties")
                ? "bg-background text-primary"
                : "text-secondary hover:text-primary"
            }`}
          >
            Properties
          </Link>
          <Link
            href="/household"
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              isActive("/household") ? "bg-background text-primary" : "text-secondary hover:text-primary"
            }`}
          >
            Household
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-secondary sm:inline">{session.name}</span>
          <button
            onClick={handleSignOut}
            aria-label="Log out"
            className="flex items-center gap-1.5 rounded-lg border border-border-strong px-2.5 py-1.5 text-sm font-medium text-secondary transition hover:bg-background hover:text-primary"
          >
            <LogOutIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
