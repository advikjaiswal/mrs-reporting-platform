import type { OrgVerificationStatus } from "@prisma/client";

/**
 * Pure mapping from an Organisation's verification state to what the one public status
 * page (app/register/status/[token]) should show — pulled out as its own function so the
 * branching logic (not_found / pending / verified / rejected) has a real test instead of
 * only being checked by clicking through it live, same reasoning as lib/submission-locking.ts
 * last round.
 *
 * /review finding — this used to hand-roll "PENDING" | "VERIFIED" | "REJECTED" instead of
 * importing the real Prisma enum, breaking the convention every other enum-typed helper in
 * this codebase follows (lib/notify.ts, lib/authz/scope.ts, lib/audit.ts). A future 4th status
 * value would have still failed loud at the call site (the real type is wider than the
 * hand-rolled one), but it's needless duplication that could silently drift if an enum value
 * were ever renamed without grepping for this literal copy.
 */
export type RegistrationStatusView =
  | { kind: "not_found" }
  | { kind: "pending"; orgName: string }
  | { kind: "verified"; orgName: string }
  | { kind: "rejected"; orgName: string; reason: string | null };

export function deriveRegistrationStatusView(
  org: { name: string; verificationStatus: OrgVerificationStatus; rejectionReason: string | null } | null
): RegistrationStatusView {
  if (!org) return { kind: "not_found" };
  if (org.verificationStatus === "PENDING") return { kind: "pending", orgName: org.name };
  if (org.verificationStatus === "VERIFIED") return { kind: "verified", orgName: org.name };
  return { kind: "rejected", orgName: org.name, reason: org.rejectionReason };
}
