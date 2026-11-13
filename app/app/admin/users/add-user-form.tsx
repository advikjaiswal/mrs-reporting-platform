"use client";

import { useActionState, useRef, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { createUserAction } from "../actions";

/** createUserAction now returns {error} instead of throwing — same reasoning as
 *  AddOrganisationForm. */
export function AddUserForm({ isSuperAdmin, orgs }: { isSuperAdmin: boolean; orgs: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createUserAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && !state.error) {
      toast.success("Account created");
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      {state?.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" required disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Temporary password</Label>
          <Input id="password" name="password" type="text" required minLength={8} disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="role">Role</Label>
          {isSuperAdmin ? (
            <select id="role" name="role" required disabled={pending} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="VIC_ADMIN">Admin</option>
              <option value="ZBL">ZBL</option>
              <option value="RMF">RMF</option>
              <option value="PARTNER_ORG">Partner Organisation</option>
            </select>
          ) : (
            <>
              <input type="hidden" name="role" value="PARTNER_ORG" />
              <Input value="Partner Organisation" disabled className="text-muted-foreground" />
            </>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="organisationId">Organisation (Partner Org only)</Label>
          <select id="organisationId" name="organisationId" disabled={pending} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
            <option value="">—</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create user"}
          </Button>
        </div>
      </div>
    </form>
  );
}
