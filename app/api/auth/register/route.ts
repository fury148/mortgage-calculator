import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { name, email, password, householdMode, householdName, inviteCode } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  let household;
  if (householdMode === "create") {
    household = await prisma.household.create({
      data: {
        name: householdName!,
        inviteCode: nanoid(8),
      },
    });
  } else {
    household = await prisma.household.findUnique({
      where: { inviteCode: inviteCode! },
    });
    if (!household) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 404 });
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      memberships: {
        create: {
          householdId: household.id,
          role: householdMode === "create" ? "owner" : "member",
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
