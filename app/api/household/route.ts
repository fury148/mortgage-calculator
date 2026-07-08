import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, AuthzError } from "@/lib/authz";
import { householdCurrencySchema } from "@/lib/validation";

export async function GET() {
  try {
    const { householdId } = await requireHouseholdId();
    const household = await prisma.household.findUnique({
      where: { id: householdId },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { joinedAt: "asc" },
        },
      },
    });
    return NextResponse.json({ household });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function PATCH(request: Request) {
  try {
    const { householdId } = await requireHouseholdId();
    const body = await request.json();
    const parsed = householdCurrencySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const household = await prisma.household.update({
      where: { id: householdId },
      data: { currency: parsed.data.currency },
    });
    return NextResponse.json({ household });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
