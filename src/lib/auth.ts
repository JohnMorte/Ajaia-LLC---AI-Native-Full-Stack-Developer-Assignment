import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { SESSION_COOKIE, verifySessionToken } from "./session";

export type CurrentUser = { id: string; name: string; email: string };

/** Resolve the logged-in (mock) user from the signed session cookie. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const userId = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
}
