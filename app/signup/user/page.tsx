import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/db/client";
import { SignupUserForm } from "./signup-user-form";

// Caught live in production testing: this page has no auth/cookie read, so Next.js's static
// analysis treated it as static and ISR-cached the org list for up to 5 minutes — a newly
// registered or just-verified org could be invisible to "anyone, any time" exactly as long.
export const dynamic = "force-dynamic";

export default async function SignupUserPage() {
  // Funding agencies (RMF, ZBL, etc.) are intermediaries, not grantees — the client's explicit
  // ask was that they be "visible and accessible exclusively to the Super Admin." This public,
  // unauthenticated page must exclude them from the dropdown, same restriction already enforced
  // on the admin side (app/app/admin/users/page.tsx's mainOrgs split).
  const orgs = await prisma.organisation.findMany({
    where: { isFundingAgency: false },
    orderBy: { name: "asc" },
    select: { id: true, name: true, verificationStatus: true, rejectionReason: true },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <UserPlus className="size-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Create a user profile</h1>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Pick your organisation below. If it&apos;s already verified by VIC, you can create your account right away —
              anyone from a verified organisation can do this independently, any time.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <SignupUserForm orgs={orgs} />
        </div>
      </div>
    </div>
  );
}
