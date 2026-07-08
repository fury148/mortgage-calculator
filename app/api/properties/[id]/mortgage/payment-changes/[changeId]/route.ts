import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { paymentChangeSchema } from "@/lib/validation";

async function assertChangeInProperty(changeId: string, propertyId: string) {
  const change = await prisma.monthlyPaymentChange.findFirst({
    where: { id: changeId, mortgage: { propertyId } },
  });
  if (!change) throw new AuthzError("Payment change not found", 404);
  return change;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; changeId: string }> }
) {
  const { id, changeId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertChangeInProperty(changeId, id);

    const body = await request.json();
    const parsed = paymentChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const paymentChange = await prisma.monthlyPaymentChange.update({
      where: { id: changeId },
      data: {
        effectiveDate: parsed.data.effectiveDate,
        previousMonthlyPayment: parsed.data.previousMonthlyPayment,
        newMonthlyPayment: parsed.data.newMonthlyPayment,
        note: parsed.data.note || null,
      },
    });
    return NextResponse.json({ paymentChange });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; changeId: string }> }
) {
  const { id, changeId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertChangeInProperty(changeId, id);

    await prisma.monthlyPaymentChange.delete({ where: { id: changeId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
