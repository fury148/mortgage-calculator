import { prisma } from "@/lib/prisma";
import { requireHouseholdId } from "@/lib/authz";
import { RentForm } from "@/components/rent/RentForm";
import { RentLogTable } from "@/components/rent/RentLogTable";

export default async function RentTabPage({
  params,
}: {
  params: { propertyId: string };
}) {
  const { propertyId } = params;
  const { householdId } = await requireHouseholdId();

  const [rentPayments, household] = await Promise.all([
    prisma.rentPayment.findMany({
      where: { propertyId },
      orderBy: { date: "desc" },
    }),
    prisma.household.findUnique({ where: { id: householdId }, select: { currency: true } }),
  ]);
  const currency = household?.currency ?? "USD";

  return (
    <div className="flex flex-col gap-6">
      <RentForm propertyId={propertyId} currency={currency} />
      <RentLogTable
        propertyId={propertyId}
        currency={currency}
        rentPayments={rentPayments.map((p) => ({
          id: p.id,
          date: p.date.toISOString(),
          amount: p.amount,
          note: p.note,
          payerName: p.payerName,
        }))}
      />
    </div>
  );
}
