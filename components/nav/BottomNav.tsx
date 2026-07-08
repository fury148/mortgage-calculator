"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { HomeIcon, UsersIcon } from "@/components/icons";

export function BottomNav() {
  const { data: session } = useSession();
  const pathname = usePathname();

  if (!session) return null;

  const startsWith = (prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/");

  const tabs = [
    { href: "/dashboard", label: "Properties", icon: HomeIcon, active: startsWith("/dashboard") || startsWith("/properties") },
    { href: "/household", label: "Household", icon: UsersIcon, active: startsWith("/household") },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)] sm:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto flex max-w-5xl items-stretch">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition ${
                tab.active ? "text-accent" : "text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
