"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db/client";

export async function loginAction(_prevState: { error?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "/app");

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      // Credentials rejected — log the attempt against the user if one
      // exists, so repeated failures are visible in the audit trail (PRD
      // §13 lists LOGIN as an audited action; failures matter at least as
      // much as successes for a security log).
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        await logAudit({ actorId: user.id, action: "LOGIN_FAILED", entityType: "User", entityId: user.id });
      }
      return { error: "Incorrect email or password." };
    }
    throw error; // rethrow the framework's redirect signal (and genuine errors)
  }
}
