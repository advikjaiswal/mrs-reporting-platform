import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { ROLE_LABEL } from "@/components/shell/real-nav-config";
import { ChangePasswordForm } from "./change-password-form";

export default async function SettingsPage() {
  const session = await requireSessionOrRedirect();

  return (
    <>
      <Topbar title="Settings" subtitle="Your account." />
      <div className="max-w-xl space-y-5 p-6">
        <ChartPanel title="Account">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Name</dt>
            <dd className="font-medium text-foreground">{session.user.name}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium text-foreground">{session.user.email}</dd>
            <dt className="text-muted-foreground">Role</dt>
            <dd className="font-medium text-foreground">{ROLE_LABEL[session.user.role]}</dd>
          </dl>
        </ChartPanel>

        <ChartPanel title="Change password" description="Choose a new password for this account.">
          <ChangePasswordForm />
        </ChartPanel>
      </div>
    </>
  );
}
