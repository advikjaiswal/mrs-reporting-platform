import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import type { Session } from "next-auth";

/**
 * /investigate finding — sessions are stateless JWTs (12h, auth.config.ts), and until now
 * nothing re-checked `active` after initial sign-in. toggleUserActiveAction flips `active` in
 * the DB, but that only ever blocked the NEXT login attempt — a session already issued before
 * deactivation kept full working access for up to 12h, which defeats the point of "revoke
 * access" for anyone who's actually logged in when it happens. Every Server Component page
 * and every Server Action/API route goes through one of the two functions below, so checking
 * here closes the gap at the one real chokepoint, without touching the Edge-runtime route
 * gate (proxy.ts), which deliberately stays DB-free (see auth.config.ts's own comment).
 */
/**
 * Exported (was a private helper) — /login's own page needs this too (see its own comment),
 * not just the two guards below.
 */
export async function isActive(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { active: true } });
  return Boolean(user?.active);
}

/** For Server Components / pages: redirects to /login if not authenticated or no longer active. */
export async function requireSessionOrRedirect(): Promise<Session> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!(await isActive(session.user.id))) redirect("/login");
  return session;
}

/** For Server Actions / route handlers: throws rather than redirecting, so the caller can turn it into a 401/toast. */
export async function requireSessionOrThrow(): Promise<Session> {
  const session = await auth();
  if (!session?.user) throw new Error("Not authenticated");
  if (!(await isActive(session.user.id))) throw new Error("Your account has been deactivated. Contact your administrator.");
  return session;
}
