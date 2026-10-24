import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Session } from "next-auth";

/** For Server Components / pages: redirects to /login if not authenticated. */
export async function requireSessionOrRedirect(): Promise<Session> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session;
}

/** For Server Actions / route handlers: throws rather than redirecting, so the caller can turn it into a 401/toast. */
export async function requireSessionOrThrow(): Promise<Session> {
  const session = await auth();
  if (!session?.user) throw new Error("Not authenticated");
  return session;
}
