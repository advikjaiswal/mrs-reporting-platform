"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db/client";
import { uniqueOrgSlug } from "@/lib/org-slug";
import { notifyRoles } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * Client follow-up — organisation self-registration. Public sibling of
 * createOrganisationAction (app/app/admin/actions.ts) — same fields, same slug logic
 * (shared via lib/org-slug.ts) — but no session required, and the new org starts PENDING
 * (the schema default), same as an admin-created one does today.
 *
 * /review finding — rate-limited by IP (lib/rate-limit.ts): this is a fully public,
 * unauthenticated endpoint that could otherwise be hit in a loop to flood pending
 * Organisation rows and bury real registrations under spam (and spam every VIC admin's
 * notification feed in the process, since notifyRoles is deliberately fail-soft and would
 * just keep succeeding under load).
 */
export async function registerOrganisationAction(
  _prevState: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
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
  const registrationToken = randomBytes(32).toString("hex");

  await prisma.organisation.create({
    data: { name, slug, orgType, contactEmail, contactPhone, states, registrationToken },
  });

  // In-app, not email — works today regardless of whether Resend is configured, and VIC
  // staff are already signed in to see it (same pattern as SUBMISSION_COMPLETED).
  await notifyRoles(["SUPER_ADMIN", "VIC_ADMIN"], {
    type: "ORG_REGISTERED",
    title: "New organisation registered",
    message: `${name} submitted a registration and is awaiting verification.`,
    link: "/app/admin/users",
  });

  redirect(`/register/status/${registrationToken}`);
}
