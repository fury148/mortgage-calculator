import { prisma } from "@/lib/prisma";
import { requireHouseholdId } from "@/lib/authz";
import { ExpenseForm } from "@/components/expense/ExpenseForm";
import { ExpenseLogTable } from "@/components/expense/ExpenseLogTable";

export default async function ExpensesTabPage({
  params,
}: {
  params: { propertyId: string };
}) {
  const { propertyId } = params;
  const { householdId } = await requireHouseholdId();

  const [expenses, members, household] = await Promise.all([
    prisma.expense.findMany({
      where: { propertyId },
      include: { paidBy: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.householdMember.findMany({
      where: { householdId },
      include: { user: { select: { id: true, name: true } } },
    }),
    prisma.household.findUnique({ where: { id: householdId }, select: { currency: true } }),
  ]);
  const currency = household?.currency ?? "USD";

  return (
    <div className="flex flex-col gap-6">
      <ExpenseForm propertyId={propertyId} members={members.map((m) => m.user)} currency={currency} />
      <ExpenseLogTable
        propertyId={propertyId}
        currency={currency}
        members={members.map((m) => m.user)}
        expenses={expenses.map((e) => ({
          id: e.id,
          date: e.date.toISOString(),
          amount: e.amount,
          category: e.category,
          note: e.note,
          paidBy: e.paidBy,
        }))}
      />
    </div>
  );
}
