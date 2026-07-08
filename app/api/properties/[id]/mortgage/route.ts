import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, assertPropertyInHousehold, AuthzError } from "@/lib/authz";
import { mortgageSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);
    const mortgage = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    return NextResponse.json({ mortgage });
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

    const body = await request.json();
    const parsed = mortgageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const existing = await prisma.mortgage.findUnique({ where: { propertyId: id } });
    if (existing) {
      return NextResponse.json({ error: "A mortgage already exists for this property" }, { status: 409 });
    }

    const mortgage = await prisma.mortgage.create({
      data: {
        propertyId: id,
        originalPrincipal: parsed.data.originalPrincipal,
        annualInterestRate: parsed.data.annualInterestRate,
        termMonths: parsed.data.termMonths,
        startDate: parsed.data.startDate,
      },
    });
    return NextResponse.json({ mortgage }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { householdId } = await requireHouseholdId();
    await assertPropertyInHousehold(id, householdId);

    const body = await request.json();
    const parsed = mortgageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const mortgage = await prisma.mortgage.update({
      where: { propertyId: id },
      data: {
        originalPrincipal: parsed.data.originalPrincipal,
        annualInterestRate: parsed.data.annualInterestRate,
        termMonths: parsed.data.termMonths,
        startDate: parsed.data.startDate,
      },
    });
    return NextResponse.json({ mortgage });
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
