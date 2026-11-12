"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { registerOrganisationAction } from "./actions";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerOrganisationAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Organisation name</Label>
        <Input id="name" name="name" required autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="orgType">Organisation type</Label>
        <Input id="orgType" name="orgType" placeholder="e.g. NGO, Trust" required />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactEmail">Contact email (optional)</Label>
          <Input id="contactEmail" name="contactEmail" type="email" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactPhone">Contact phone (optional)</Label>
          <Input id="contactPhone" name="contactPhone" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="states">States you operate in (optional)</Label>
        <Input id="states" name="states" placeholder="e.g. Maharashtra, Karnataka" />
      </div>
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Submitting…" : "Submit for verification"}
      </Button>
    </form>
  );
}
