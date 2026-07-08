import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { requireUserId, AuthzError } from "@/lib/authz";

export async function POST() {
  try {
    const userId = await requireUserId();
    const membership = await prisma.householdMember.findFirst({ where: { userId } });
    if (!membership) {
      return NextResponse.json({ error: "No household found" }, { status: 403 });
    }
    if (membership.role !== "owner") {
      return NextResponse.json({ error: "Only the household owner can regenerate the invite code" }, { status: 403 });
    }

    const household = await prisma.household.update({
      where: { id: membership.householdId },
      data: { inviteCode: nanoid(8) },
    });

    return NextResponse.json({ inviteCode: household.inviteCode });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
