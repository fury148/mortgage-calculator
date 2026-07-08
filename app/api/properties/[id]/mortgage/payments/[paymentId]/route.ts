import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { mortgagePaymentSchema } from "@/lib/validation";

async function assertPaymentInProperty(paymentId: string, propertyId: string) {
  const payment = await prisma.mortgagePayment.findFirst({
    where: { id: paymentId, mortgage: { propertyId } },
  });
  if (!payment) throw new AuthzError("Payment not found", 404);
  return payment;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  const { id, paymentId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertPaymentInProperty(paymentId, id);

    const body = await request.json();
    const parsed = mortgagePaymentSchema.safeParse(body);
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

    const payment = await prisma.mortgagePayment.update({
      where: { id: paymentId },
      data: {
        date: parsed.data.date,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
        paidById: parsed.data.paidById,
      },
    });
    return NextResponse.json({ payment });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  const { id, paymentId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertPaymentInProperty(paymentId, id);

    await prisma.mortgagePayment.delete({ where: { id: paymentId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
