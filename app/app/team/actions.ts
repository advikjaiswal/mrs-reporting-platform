"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canManageOrgUsers } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";

async function requireOrgAdmin(orgId: string) {
  const session = await requireSessionOrThrow();
  if (!canManageOrgUsers(session.user, orgId)) throw new Error("Forbidden: you cannot manage users for this organisation.");
  return session;
}

/** Org admins can only ever create PARTNER_ORG accounts scoped to their own organisation — never
 *  another role, never another org. Super Admin still uses the separate, unrestricted createUserAction. */
export async function createOrgUserAction(orgId: string, formData: FormData) {
  const session = await requireOrgAdmin(orgId);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const makeOrgAdmin = formData.get("isOrgAdmin") === "on";

  if (!email || !name || !password) throw new Error("Missing required fields.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, name, role: "PARTNER_ORG", passwordHash, organisationId: orgId, isOrgAdmin: makeOrgAdmin },
  });

  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "USER_CREATE", entityType: "User", entityId: user.id, after: { email, name, isOrgAdmin: makeOrgAdmin } });
  revalidatePath("/app/team");
}

export async function toggleOrgUserActiveAction(orgId: string, userId: string, active: boolean) {
  const session = await requireOrgAdmin(orgId);

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.organisationId !== orgId) throw new Error("Forbidden: that user is not in your organisation.");
  if (target.id === session.user.id) throw new Error("You cannot deactivate your own account.");

  await prisma.user.update({ where: { id: userId }, data: { active } });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "USER_DEACTIVATE", entityType: "User", entityId: userId, after: { active } });
  revalidatePath("/app/team");
}

export async function toggleOrgAdminAction(orgId: string, userId: string, isOrgAdmin: boolean) {
  const session = await requireOrgAdmin(orgId);

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.organisationId !== orgId) throw new Error("Forbidden: that user is not in your organisation.");
  if (target.id === session.user.id && !isOrgAdmin) throw new Error("You cannot remove your own admin access — ask a Super Admin or another org admin to do this.");

  await prisma.user.update({ where: { id: userId }, data: { isOrgAdmin } });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "USER_CREATE", entityType: "User", entityId: userId, after: { isOrgAdmin } });
  revalidatePath("/app/team");
}
