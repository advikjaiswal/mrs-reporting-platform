import { prisma } from "@/lib/db/client";

/**
 * /review finding — org self-registration and forgot-password are brand-new, fully public,
 * unauthenticated endpoints with no throttle at all, unlike login (which already has
 * failedLoginAttempts/lockedUntil). Without this, either could be hit in a tight loop: to
 * flood pending Organisation rows and bury real registrations under spam (and spam every VIC
 * admin's notification feed, since notifyRoles doesn't throw), or to email-bomb a real user
 * via forgot-password once Resend is configured.
 *
 * DB-backed, not in-memory — a serverless function instance isn't guaranteed to be reused
 * across requests, so an in-process counter wouldn't reliably catch a loop spread across
 * instances. Not a general-purpose rate-limiting service, just enough to stop an obvious loop.
 */
export async function checkRateLimit(key: string, maxAttempts: number, windowMs: number): Promise<boolean> {
  try {
    const since = new Date(Date.now() - windowMs);

    // Best-effort cleanup of this key's own stale rows, so a key that's seen real traffic
    // doesn't grow unbounded forever. A key hit once and never again still leaves one row —
    // acceptable; this isn't trying to be a generic cron-swept table.
    await prisma.rateLimitEvent.deleteMany({ where: { key, createdAt: { lt: since } } }).catch(() => {});

    const count = await prisma.rateLimitEvent.count({ where: { key, createdAt: { gte: since } } });
    if (count >= maxAttempts) return false;

    await prisma.rateLimitEvent.create({ data: { key } });
    return true;
  } catch {
    // Fails open: a transient DB hiccup (a cold-start connection blip, observed live against
    // Neon more than once this session) should never be what breaks registration or password
    // reset for a legitimate user. This is an abuse guard, not the primary security boundary.
    return true;
  }
}
