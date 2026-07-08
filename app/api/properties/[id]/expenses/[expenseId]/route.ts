import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { expenseSchema } from "@/lib/validation";

async function assertExpenseInProperty(expenseId: string, propertyId: string) {
  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, propertyId },
  });
  if (!expense) throw new AuthzError("Expense not found", 404);
  return expense;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  const { id, expenseId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertExpenseInProperty(expenseId, id);

    const body = await request.json();
    const parsed = expenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const payerMembership = await prisma.householdMember.findFirst({
      where: { userId: parsed.data.paidById, householdId },
    });
    if (!payerMembership) {
      return NextResponse.json({ error: "Payer must be a household member" }, { status: 400 });
    }

    const expense = await prisma.expense.update({
      where: { id: expenseId },
      data: {
        date: parsed.data.date,
        amount: parsed.data.amount,
        category: parsed.data.category,
        note: parsed.data.note || null,
        paidById: parsed.data.paidById,
      },
    });
    return NextResponse.json({ expense });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  const { id, expenseId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertExpenseInProperty(expenseId, id);

    await prisma.expense.delete({ where: { id: expenseId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
