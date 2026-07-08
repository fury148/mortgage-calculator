import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { rentPaymentSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const rentPayments = await prisma.rentPayment.findMany({
      where: { propertyId: id },
      orderBy: { date: "desc" },
    });
    return NextResponse.json({ rentPayments });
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
    const userId = await requireUserId();

    const body = await request.json();
    const parsed = rentPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const rentPayment = await prisma.rentPayment.create({
      data: {
        propertyId: id,
        date: parsed.data.date,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
        payerName: parsed.data.payerName || null,
        loggedById: userId,
      },
    });
    return NextResponse.json({ rentPayment }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
