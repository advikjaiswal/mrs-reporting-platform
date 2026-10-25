import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

/**
 * Checklist §8 "Configure uptime and error monitoring." No external monitoring
 * service (Sentry/UptimeRobot/Pingdom/...) is wired up — that needs an account and
 * API keys only the user can provide — but this gives any such service, or a plain
 * cron-based curl check, a real endpoint to watch: it fails loudly (500) the moment
 * the database is unreachable instead of reporting healthy by default.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "connected", checkedAt: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ status: "error", db: "unreachable", message: e instanceof Error ? e.message : "Unknown error" }, { status: 500 });
  }
}
