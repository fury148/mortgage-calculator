import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, type SessionPayload } from "@/lib/session";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/** Verifies credentials against the database and, if valid, establishes a session cookie. */
export async function authenticate(email: string, password: string): Promise<SessionPayload | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!user) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  const session: SessionPayload = { id: user.id, email: user.email, name: user.name };
  await setSessionCookie(session);
  return session;
}
