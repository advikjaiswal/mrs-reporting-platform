/**
 * Pure mapping from a looked-up Organisation's verification state to what /signup/user
 * should show once someone picks it from the dropdown — pulled out as its own function so
 * the branching (verified/pending/rejected) has a real test instead of only being checked by
 * clicking through it live. Replaces lib/org-registration-status.ts (removed along with the
 * token-based registration flow it served — see app/register/actions.ts's comment).
 */
export type OrgLookupStatus =
  | { kind: "verified"; orgId: string; orgName: string }
  | { kind: "pending"; orgName: string }
  | { kind: "rejected"; orgName: string; reason: string | null };

export function deriveOrgLookupStatus(org: {
  id: string;
  name: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  rejectionReason: string | null;
}): OrgLookupStatus {
  if (org.verificationStatus === "VERIFIED") return { kind: "verified", orgId: org.id, orgName: org.name };
  if (org.verificationStatus === "PENDING") return { kind: "pending", orgName: org.name };
  return { kind: "rejected", orgName: org.name, reason: org.rejectionReason };
}
