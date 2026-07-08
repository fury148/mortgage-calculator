import { notFound } from "next/navigation";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { TabNav } from "@/components/property/TabNav";

export default async function PropertyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { propertyId: string };
}) {
  const { propertyId } = params;

  let property;
  try {
    const { householdId } = await requireHouseholdId();
    property = await assertPropertyInHousehold(propertyId, householdId);
  } catch (err) {
    if (err instanceof AuthzError) {
      notFound();
    }
    throw err;
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight text-primary">{property.name}</h1>
      {property.address && <p className="mb-4 text-sm text-secondary">{property.address}</p>}
      <TabNav propertyId={propertyId} />
      {children}
    </div>
  );
}
