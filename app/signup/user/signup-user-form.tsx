"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle, AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { deriveOrgLookupStatus, type OrgLookupStatus } from "@/lib/org-lookup";
import { createUserProfileAction } from "./actions";

type OrgOption = { id: string; name: string; verificationStatus: "PENDING" | "VERIFIED" | "REJECTED"; rejectionReason: string | null };

export function SignupUserForm({ orgs }: { orgs: OrgOption[] }) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [state, formAction, pending] = useActionState(createUserProfileAction, undefined);

  const selectedOrg = orgs.find((o) => o.id === selectedId);
  const status: OrgLookupStatus | null = selectedOrg ? deriveOrgLookupStatus(selectedOrg) : null;

  if (state?.success) {
    return (
      <Alert>
        <CheckCircle2 className="size-4" />
        <AlertDescription>
          Account created.{" "}
          <Link href="/login" className="font-medium underline">
            Sign in now
          </Link>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="org-select">Your organisation</Label>
        {/* value is always a string (never undefined) so the Select stays controlled from
            its first render — switching controlled/uncontrolled mid-life triggers a Base UI
            warning and is exactly the kind of thing that only shows up once you actually
            click through the flow. */}
        <Select value={selectedId} onValueChange={(v) => setSelectedId(v ?? "")}>
          <SelectTrigger id="org-select" className="w-full">
            {/* Base UI's Select.Value renders the raw `value` (the org id) unless given a
                render function — without this it showed the id string, not the org name. */}
            <SelectValue placeholder="Search for your organisation…">
              {(value: string | null) => orgs.find((o) => o.id === value)?.name}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {orgs.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                <span className="flex items-center gap-1.5">
                  {o.verificationStatus === "VERIFIED" && <CheckCircle2 className="size-3.5 shrink-0 text-[#0ca30c]" />}
                  {o.name}
                  {o.verificationStatus !== "VERIFIED" && <span className="text-xs text-muted-foreground">(not yet verified)</span>}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {orgs.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No organisations registered yet.{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Register yours first
            </Link>
            .
          </p>
        )}
      </div>

      {status?.kind === "pending" && (
        <Alert>
          <Clock className="size-4 text-amber-500" />
          <AlertDescription>
            {status.orgName} is still awaiting verification. Please reach out to your VIC Point of Contact and ask them to
            verify your organisation — once approved, come back here to create your account.
          </AlertDescription>
        </Alert>
      )}

      {status?.kind === "rejected" && (
        <Alert variant="destructive">
          <XCircle className="size-4" />
          <AlertDescription>
            {status.orgName}&apos;s profile was not approved{status.reason ? `: ${status.reason}` : "."} Please reach out to
            your VIC Point of Contact for next steps.
          </AlertDescription>
        </Alert>
      )}

      {status?.kind === "verified" && (
        <form action={formAction} className="flex flex-col gap-4 border-t border-border pt-4">
          <input type="hidden" name="organisationId" value={status.orgId} />
          {state?.error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" name="name" required disabled={pending} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required disabled={pending} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} disabled={pending} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} disabled={pending} />
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </form>
      )}
    </div>
  );
}
