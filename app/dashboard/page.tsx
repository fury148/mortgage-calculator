import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId } from "@/lib/authz";
import { PropertyCard } from "@/components/PropertyCard";
import { button } from "@/lib/ui";
import { PlusIcon, HomeIcon } from "@/components/icons";

export default async function DashboardPage() {
  const { householdId } = await requireHouseholdId();
  const properties = await prisma.property.findMany({
    where: { householdId },
    include: { mortgage: { select: { originalPrincipal: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-primary">Properties</h1>
        <Link href="/properties/new" className={button.primary}>
          <PlusIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Add property</span>
        </Link>
      </div>

      {properties.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-background text-muted">
            <HomeIcon className="h-6 w-6" />
          </span>
          <div>
            <p className="font-medium text-primary">No properties yet</p>
            <p className="mt-1 text-sm text-secondary">Add your first property to start tracking its mortgage.</p>
          </div>
          <Link href="/properties/new" className={`${button.primary} mt-2`}>
            <PlusIcon className="h-4 w-4" />
            Add property
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  );
}
