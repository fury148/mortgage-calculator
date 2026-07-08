import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { expenseSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const expenses = await prisma.expense.findMany({
      where: { propertyId: id },
      include: { paidBy: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    });
    return NextResponse.json({ expenses });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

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

    const expense = await prisma.expense.create({
      data: {
        propertyId: id,
        date: parsed.data.date,
        amount: parsed.data.amount,
        category: parsed.data.category,
        note: parsed.data.note || null,
        paidById: parsed.data.paidById,
      },
    });
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
