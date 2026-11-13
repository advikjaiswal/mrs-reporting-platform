import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ClipboardCheck className="size-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Register your organisation</h1>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Before anyone at your organisation can log in, your profile needs to be submitted here and verified by
              VIC. Once that&apos;s done, you&apos;ll be able to create individual accounts for your team.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <RegisterForm />
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
          {" · "}
          Organisation already verified?{" "}
          <Link href="/signup/user" className="font-medium text-primary hover:underline">
            Create a user profile
          </Link>
        </p>
      </div>
    </div>
  );
}
