import Link from "next/link";
import { HomeIcon } from "@/components/icons";

type Property = {
  id: string;
  name: string;
  address: string | null;
  mortgage: { originalPrincipal: number } | null;
};

export function PropertyCard({ property }: { property: Property }) {
  return (
    <Link
      href={`/properties/${property.id}`}
      className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle transition hover:border-border-strong hover:shadow-card sm:p-5"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-secondary transition group-hover:text-accent">
        <HomeIcon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h3 className="truncate font-medium text-primary">{property.name}</h3>
        {property.address && <p className="truncate text-sm text-secondary">{property.address}</p>}
        <p className="mt-2 inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted">
          {property.mortgage ? "Mortgage set up" : "No mortgage yet"}
        </p>
      </div>
    </Link>
  );
}
