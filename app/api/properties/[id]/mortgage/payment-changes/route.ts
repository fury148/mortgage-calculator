import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { paymentChangeSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const mortgage = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    if (!mortgage) return NextResponse.json({ paymentChanges: [] });

    const paymentChanges = await prisma.monthlyPaymentChange.findMany({
      where: { mortgageId: mortgage.id },
      orderBy: { effectiveDate: "desc" },
    });
    return NextResponse.json({ paymentChanges });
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
    const parsed = paymentChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const paymentChange = await prisma.monthlyPaymentChange.create({
      data: {
        mortgageId: mortgage.id,
        effectiveDate: parsed.data.effectiveDate,
        previousMonthlyPayment: parsed.data.previousMonthlyPayment,
        newMonthlyPayment: parsed.data.newMonthlyPayment,
        note: parsed.data.note || null,
      },
    });
    return NextResponse.json({ paymentChange }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
