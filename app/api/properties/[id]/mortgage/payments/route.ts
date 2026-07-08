import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { mortgagePaymentSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const mortgage = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    if (!mortgage) return NextResponse.json({ payments: [] });

    const payments = await prisma.mortgagePayment.findMany({
      where: { mortgageId: mortgage.id },
      include: { paidBy: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    });
    return NextResponse.json({ payments });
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

    const mortgage = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    if (!mortgage) {
      return NextResponse.json({ error: "No mortgage set up for this property yet" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = mortgagePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    // Ensure the payer is actually a member of this household.
    const payerMembership = await prisma.householdMember.findFirst({
      where: { userId: parsed.data.paidById, householdId },
    });
    if (!payerMembership) {
      return NextResponse.json({ error: "Payer must be a household member" }, { status: 400 });
    }

    const payment = await prisma.mortgagePayment.create({
      data: {
        mortgageId: mortgage.id,
        paidById: parsed.data.paidById,
        date: parsed.data.date,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
      },
    });
    return NextResponse.json({ payment }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
