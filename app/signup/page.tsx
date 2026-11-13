import Link from "next/link";
import { Building2, UserPlus, ArrowRight } from "lucide-react";

export default function SignupChooserPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-lg font-semibold">Sign up</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose what you need — these are two separate processes.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/register"
            className="group flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold">Register an Organization</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                First time here? Submit your organisation&apos;s profile for VIC to verify.
              </p>
            </div>
            <span className="mt-auto flex items-center gap-1 text-sm font-medium text-primary">
              Get started
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
          <Link
            href="/signup/user"
            className="group flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UserPlus className="size-5" />
            </div>
            <div>
              <h2 className="font-semibold">Create a User Profile</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your organisation is already registered and verified? Create your own login here.
              </p>
            </div>
            <span className="mt-auto flex items-center gap-1 text-sm font-medium text-primary">
              Get started
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
