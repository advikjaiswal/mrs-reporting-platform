"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { assertRole } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import type { Role, ThematicArea } from "@prisma/client";

async function requireSuperAdmin() {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);
  return session;
}

export async function createUserAction(formData: FormData) {
  const session = await requireSuperAdmin();

  const email = String(formData.get("email")).trim().toLowerCase();
  const name = String(formData.get("name")).trim();
  const role = String(formData.get("role")) as Role;
  const organisationId = formData.get("organisationId") ? String(formData.get("organisationId")) : null;
  const thematicAreas = formData.getAll("thematicAreas") as ThematicArea[];
  const password = String(formData.get("password"));

  if (!email || !name || !role || !password) throw new Error("Missing required fields.");
  if (role === "PARTNER_ORG" && !organisationId) throw new Error("Partner Organisation users must be linked to an organisation.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, name, role, passwordHash, organisationId: role === "PARTNER_ORG" ? organisationId : null, thematicAreas: role === "VIC_ADMIN" ? thematicAreas : [] },
  });

  await logAudit({ actorId: session.user.id, action: "USER_CREATE", entityType: "User", entityId: user.id, after: { email, name, role } });
  revalidatePath("/app/admin/users");
}

export async function toggleUserActiveAction(userId: string, active: boolean) {
  const session = await requireSuperAdmin();
  await prisma.user.update({ where: { id: userId }, data: { active } });
  await logAudit({ actorId: session.user.id, action: "USER_DEACTIVATE", entityType: "User", entityId: userId, after: { active } });
  revalidatePath("/app/admin/users");
}

export async function verifyOrgAction(orgId: string) {
  const session = await requireSuperAdmin();
  await prisma.organisation.update({ where: { id: orgId }, data: { verified: true, verifiedAt: new Date(), verifiedById: session.user.id } });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_VERIFY", entityType: "Organisation", entityId: orgId });
  revalidatePath("/app/admin/users");
}
