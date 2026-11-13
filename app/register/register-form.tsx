"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { registerOrganisationAction } from "./actions";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerOrganisationAction, undefined);

  // Client follow-up round 3 — no more redirect to a one-shot token link. Success shows
  // right here, and points at the independent, reusable /signup/user flow for anyone at this
  // org (now or later, whoever they are) to create their own account once VIC verifies it.
  if (state?.success) {
    return (
      <Alert>
        <CheckCircle2 className="size-4" />
        <AlertDescription>
          Your organisation&apos;s profile has been submitted. Please reach out to your VIC Point of Contact and ask them to
          verify it. Once approved, anyone from your organisation can create their account at{" "}
          <Link href="/signup/user" className="font-medium underline">
            Create a User Profile
          </Link>
          .
        </AlertDescription>
      </Alert>
    );
  }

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
