import { CheckCircle2, Clock, XCircle, HelpCircle } from "lucide-react";
import { prisma } from "@/lib/db/client";
import { deriveRegistrationStatusView } from "@/lib/org-registration-status";
import { RegisterUserForm } from "./register-user-form";

export default async function RegistrationStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const org = await prisma.organisation.findFirst({
    where: { registrationToken: token },
    select: { name: true, verificationStatus: true, rejectionReason: true },
  });
  const view = deriveRegistrationStatusView(org);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          {view.kind === "not_found" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <HelpCircle className="size-8 text-muted-foreground" />
              <div>
                <h1 className="text-base font-semibold">Link not recognised</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  This registration link doesn&apos;t match anything on file. Double-check the link, or{" "}
                  <a href="/register" className="font-medium text-primary hover:underline">
                    register again
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {view.kind === "pending" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <Clock className="size-8 text-amber-500" />
              <div>
                <h1 className="text-base font-semibold">{view.orgName}&apos;s profile is awaiting verification</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your organisation&apos;s profile has been submitted successfully. Please reach out to your VIC Point of
                  Contact and request verification of your organisation&apos;s profile. Once VIC approves it, come back to
                  this same page — your team will be able to create individual accounts here.
                </p>
                <p className="mt-3 text-xs text-muted-foreground">Bookmark this page so you can check back.</p>
              </div>
            </div>
          )}

          {view.kind === "verified" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-center gap-3 text-center">
                <CheckCircle2 className="size-8 text-[#0ca30c]" />
                <div>
                  <h1 className="text-base font-semibold">{view.orgName} is approved</h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your organisation&apos;s profile has been verified by VIC. Create an account below to get started —
                    anyone on your team can use this same link to create their own account too.
                  </p>
                </div>
              </div>
              <RegisterUserForm token={token} />
            </div>
          )}

          {view.kind === "rejected" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <XCircle className="size-8 text-destructive" />
              <div>
                <h1 className="text-base font-semibold">{view.orgName}&apos;s profile was not approved</h1>
                {view.reason && (
                  <p className="mt-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{view.reason}</p>
                )}
                <p className="mt-3 text-sm text-muted-foreground">
                  Please reach out to your VIC Point of Contact for next steps.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
