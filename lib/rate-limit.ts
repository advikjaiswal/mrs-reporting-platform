import { prisma } from "@/lib/db/client";

/**
 * Live-verified finding (`cf-connecting-ip` + `x-forwarded-for` from the same request logged
 * to different, genuinely-distinct Cloudflare edge IPs across a tight loop of real attempts)
 * — `ia.vic.org.in` sits behind Cloudflare, whose anycast network means the connection Vercel
 * actually sees is a different Cloudflare edge node practically every request, NOT the real
 * visitor. `x-forwarded-for`'s first entry was therefore never the real client IP for traffic
 * through the custom domain, which silently broke every IP-based rate limit in this app
 * (login, register, signup/user, forgot-password all used this same extraction) — not a
 * theoretical gap, confirmed live: 23 real login attempts from one unchanging test machine
 * landed under 3 different keys, none anywhere near the threshold.
 *
 * `cf-connecting-ip` is Cloudflare's own header, set authoritatively to the real visitor IP
 * and not influenced by its anycast routing. It is NOT a universal fix on its own — the raw
 * `*.vercel.app` domain is still live and bypasses Cloudflare entirely, so a request straight
 * to that domain could forge this header with no Cloudflare in between to overwrite it. This
 * closes the common-path bug (real traffic through the actual custom domain); the
 * direct-origin bypass is a separate, bigger call (block/redirect the raw Vercel domain, or
 * verify requests actually came through Cloudflare) flagged separately, not silently handled
 * here.
 */
export function getClientIp(h: Headers): string {
  return h.get("cf-connecting-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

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
