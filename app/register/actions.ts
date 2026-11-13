"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/db/client";
import { uniqueOrgSlug } from "@/lib/org-slug";
import { notifyRoles } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * Client follow-up round 3 — "the requirement that users remain on the same page after
 * registering an organization is not practical... creates a redundant process." This used to
 * generate a per-org registrationToken and redirect to a one-shot bookmarkable status page —
 * which meant every single representative of an org (not just the first one) needed that
 * exact link to ever create an account, with no way in for anyone who closed the tab or
 * joined later. Replaced entirely: this just creates the org and reports success inline, no
 * token, no redirect. Creating a user account for an already-registered org is now a fully
 * independent flow (/signup/user) that looks organisations up by name/dropdown instead of a
 * link — see lib/org-lookup.ts.
 */
export async function registerOrganisationAction(
  _prevState: { error?: string; success?: boolean } | undefined,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const name = String(formData.get("name") ?? "").trim();
  const orgType = String(formData.get("orgType") ?? "").trim();
  const contactEmail = String(formData.get("contactEmail") ?? "").trim().toLowerCase() || null;
  const contactPhone = String(formData.get("contactPhone") ?? "").trim() || null;
  const states = String(formData.get("states") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name || !orgType) return { error: "Organisation name and type are required." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const allowed = await checkRateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!allowed) return { error: "Too many registrations from this connection recently. Please try again later." };

  const slug = await uniqueOrgSlug(name);
  await prisma.organisation.create({ data: { name, slug, orgType, contactEmail, contactPhone, states } });

  // In-app, not email — works today regardless of whether Resend is configured, and VIC
  // staff are already signed in to see it (same pattern as SUBMISSION_COMPLETED).
  await notifyRoles(["SUPER_ADMIN", "VIC_ADMIN"], {
    type: "ORG_REGISTERED",
    title: "New organisation registered",
    message: `${name} submitted a registration and is awaiting verification.`,
    link: "/app/admin/users",
  });

  return { success: true };
}
