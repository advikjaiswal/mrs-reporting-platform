import { prisma } from "@/lib/db/client";
import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await prisma.user.findUnique({ where: { resetToken: token }, select: { resetTokenExpiresAt: true } });
  const valid = Boolean(user?.resetTokenExpiresAt && user.resetTokenExpiresAt > new Date());

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5">
              <path d="M12 2L2 7l10 5 10-5-10-5Z" strokeLinejoin="round" />
              <path d="M2 17l10 5 10-5M2 12l10 5 10-5" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold">MRS Reporting Platform</h1>
            <p className="text-sm text-muted-foreground">Set a new password</p>
          </div>
        </div>
        {valid ? (
          <ResetPasswordForm token={token} />
        ) : (
          <p className="text-center text-sm text-muted-foreground">This reset link is invalid or has expired. Ask an Admin to send a new one.</p>
        )}
      </div>
    </div>
  );
}
