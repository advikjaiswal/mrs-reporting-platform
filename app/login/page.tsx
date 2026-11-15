import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { isActive } from "@/lib/authz/session";
import { LoginForm } from "./login-form";

/**
 * /investigate finding (live H1 verification) — this used to redirect to /app on any valid
 * JWT (`auth()` alone), which doesn't check `active` the same way `requireSessionOrRedirect`
 * does. A deactivated user's JWT is still cryptographically valid for up to 12h (that's the
 * whole gap H1 closed at the page/action level) — so visiting any /app/* page correctly
 * bounced them to /login (requireSessionOrRedirect sees `active: false`), but THIS page then
 * saw the same still-valid JWT and bounced them straight back to /app, which bounced them
 * back here again: an infinite redirect loop ending in ERR_TOO_MANY_REDIRECTS instead of a
 * clean sign-in screen. Caught live: the actual data-access boundary never failed (a
 * deactivated user never reached any protected page or action), but the failure mode for
 * them was a broken browser error instead of being dropped back at login. Fixed by checking
 * `active` here too — a deactivated user now just sees the normal sign-in form, consistent
 * with auth.ts's authorize() already refusing their next login attempt either way.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const session = await auth();
  if (session?.user && (await isActive(session.user.id))) redirect("/app");
  const { callbackUrl } = await searchParams;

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
            <p className="text-sm text-muted-foreground">Sign in to continue</p>
          </div>
        </div>
        <LoginForm callbackUrl={callbackUrl ?? "/app"} />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
