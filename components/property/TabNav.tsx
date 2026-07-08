"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TabNav({ propertyId }: { propertyId: string }) {
  const pathname = usePathname();
  const tabs = [
    { label: "Mortgage", href: `/properties/${propertyId}/mortgage` },
    { label: "Rent", href: `/properties/${propertyId}/rent` },
    { label: "Expenses", href: `/properties/${propertyId}/expenses` },
  ];

  return (
    <div className="mb-6 grid grid-cols-3 gap-1 rounded-lg border border-border bg-background p-1 sm:inline-flex sm:w-auto">
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-md px-4 py-1.5 text-center text-sm font-medium transition ${
              active ? "bg-surface text-primary shadow-subtle" : "text-secondary hover:text-primary"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
