import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { depositContributionSchema } from "@/lib/validation";

async function assertDepositInProperty(depositId: string, propertyId: string) {
  const deposit = await prisma.depositContribution.findFirst({
    where: { id: depositId, mortgage: { propertyId } },
  });
  if (!deposit) throw new AuthzError("Deposit contribution not found", 404);
  return deposit;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; depositId: string }> }
) {
  const { id, depositId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertDepositInProperty(depositId, id);

    const body = await request.json();
    const parsed = depositContributionSchema.safeParse(body);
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

    const deposit = await prisma.depositContribution.update({
      where: { id: depositId },
      data: {
        date: parsed.data.date,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
        paidById: parsed.data.paidById,
      },
    });
    return NextResponse.json({ deposit });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; depositId: string }> }
) {
  const { id, depositId } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    await assertDepositInProperty(depositId, id);

    await prisma.depositContribution.delete({ where: { id: depositId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
