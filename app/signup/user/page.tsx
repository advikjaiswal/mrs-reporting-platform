import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/db/client";
import { SignupUserForm } from "./signup-user-form";

export default async function SignupUserPage() {
  const orgs = await prisma.organisation.findMany({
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
