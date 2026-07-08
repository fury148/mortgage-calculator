import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, AuthzError } from "@/lib/authz";
import { propertySchema } from "@/lib/validation";

export async function GET() {
  try {
    const { householdId } = await requireHouseholdId();
    const properties = await prisma.property.findMany({
      where: { householdId },
      include: { mortgage: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ properties });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function POST(request: Request) {
  try {
    const { householdId } = await requireHouseholdId();
    const body = await request.json();
    const parsed = propertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const property = await prisma.property.create({
      data: {
        householdId,
        name: parsed.data.name,
        address: parsed.data.address || null,
      },
    });
    return NextResponse.json({ property }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
