import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { rentPaymentSchema } from "@/lib/validation";

async function assertRentInProperty(rentId: string, propertyId: string) {
  const rentPayment = await prisma.rentPayment.findFirst({
    where: { id: rentId, propertyId },
  });
  if (!rentPayment) throw new AuthzError("Rent payment not found", 404);
  return rentPayment;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; rentId: string }> }
) {
  const { id, rentId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertRentInProperty(rentId, id);

    const body = await request.json();
    const parsed = rentPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const rentPayment = await prisma.rentPayment.update({
      where: { id: rentId },
      data: {
        date: parsed.data.date,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
        payerName: parsed.data.payerName || null,
      },
    });
    return NextResponse.json({ rentPayment });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; rentId: string }> }
) {
  const { id, rentId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertRentInProperty(rentId, id);

    await prisma.rentPayment.delete({ where: { id: rentId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
