import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export class AuthzError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Resolves the signed-in user's id, or throws a 401. */
export async function requireUserId(): Promise<string> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new AuthzError("Not authenticated", 401);
  }
  return session.user.id;
}

/** Resolves the signed-in user's household id, or throws 401/403. */
export async function requireHouseholdId(): Promise<{ userId: string; householdId: string }> {
  const userId = await requireUserId();
  const membership = await prisma.householdMember.findFirst({
    where: { userId },
  });
  if (!membership) {
    throw new AuthzError("No household found for user", 403);
  }
  return { userId, householdId: membership.householdId };
}

/** Verifies a property belongs to the given household, returning it. Throws 404 otherwise. */
export async function assertPropertyInHousehold(propertyId: string, householdId: string) {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, householdId },
  });
  if (!property) {
    throw new AuthzError("Property not found", 404);
  }
  return property;
}

/** Verifies a mortgage belongs to a property within the given household. Throws 404 otherwise. */
export async function assertMortgageInHousehold(mortgageId: string, householdId: string) {
  const mortgage = await prisma.mortgage.findFirst({
    where: { id: mortgageId, property: { householdId } },
    include: { property: true },
  });
  if (!mortgage) {
    throw new AuthzError("Mortgage not found", 404);
  }
  return mortgage;
}
