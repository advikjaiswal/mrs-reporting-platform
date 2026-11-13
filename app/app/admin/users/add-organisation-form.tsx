"use client";

import { useActionState, useRef, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { createOrganisationAction } from "../actions";

/** createOrganisationAction now returns {error} instead of throwing — a plain
 *  <form action={createOrganisationAction}> never read that return value at all (only
 *  useActionState-bound actions do), so there was previously no way to show a validation
 *  error here short of the production-redacted error.tsx fallback. */
export function AddOrganisationForm() {
  const [state, formAction, pending] = useActionState(createOrganisationAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && !state.error) {
      toast.success("Organisation added");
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orgName">Organisation name</Label>
          <Input id="orgName" name="name" required disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orgType">Organisation type</Label>
          <Input id="orgType" name="orgType" placeholder="e.g. NGO, Trust" required disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactEmail">Contact email (optional)</Label>
          <Input id="contactEmail" name="contactEmail" type="email" disabled={pending} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactPhone">Contact phone</Label>
          <Input id="contactPhone" name="contactPhone" disabled={pending} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1.5">
          <Label htmlFor="states">States (comma-separated)</Label>
          <Input id="states" name="states" placeholder="e.g. Maharashtra, Karnataka" disabled={pending} />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add organisation"}
          </Button>
        </div>
      </div>
    </form>
  );
}
