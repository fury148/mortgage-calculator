"use client";

import { createContext, useContext } from "react";
import type { SessionPayload } from "@/lib/jwt";

const SessionContext = createContext<SessionPayload | null>(null);

export function Providers({
  user,
  children,
}: {
  user: SessionPayload | null;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

/** The signed-in user, as established server-side and passed down from the root layout. */
export function useSession() {
  return useContext(SessionContext);
}

export async function signOut() {
  await fetch("/api/auth/logout", { method: "POST" });
}
