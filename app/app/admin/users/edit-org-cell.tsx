"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { editOrganisationAction } from "../actions";

type OrgFields = { name: string; orgType: string; contactEmail: string | null; contactPhone: string | null; states: string[]; parentOrganisationId: string | null; isFundingAgency?: boolean };

/** Client follow-up round 3 — "we should have the ability to edit organizational profiles,"
 *  which never existed before this. Same toggle-to-inline-form pattern as
 *  editable-email-cell.tsx, extended to the organisation's full field set. Deliberately
 *  doesn't touch verification status — that's Verify/Reject's job, not Edit's.
 *
 *  Org hierarchy (2026-11-16) — `otherOrgs` excludes this org itself (an org can't be its
 *  own parent, enforced again server-side in editOrganisationAction).
 *
 *  Funding agencies (2026-11-17) — `isSuperAdmin` gates the "Funding agency" checkbox; a
 *  VIC_ADMIN never sees it, and editOrganisationAction ignores the field from anyone else
 *  anyway (defense in depth, not just a hidden input). */
export function EditOrgCell({ orgId, org, otherOrgs, isSuperAdmin = false }: { orgId: string; org: OrgFields; otherOrgs: { id: string; name: string }[]; isSuperAdmin?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(null);
          setEditing(true);
        }}
        className="group flex items-center gap-1.5 text-left font-medium text-foreground"
      >
        {org.name}
        <Pencil className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </button>
    );
  }

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await editOrganisationAction(orgId, undefined, formData);
      if (result.error) {
        setError(result.error);
      } else {
        toast.success("Organisation updated");
        setEditing(false);
      }
    });
  }

  return (
    <form action={handleSubmit} className="flex min-w-72 flex-col gap-2 rounded-md border border-border bg-muted/30 p-3">
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-name-${orgId}`} className="text-[11px]">
          Name
        </Label>
        <Input id={`edit-name-${orgId}`} name="name" defaultValue={org.name} className="h-8" disabled={pending} required />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-type-${orgId}`} className="text-[11px]">
          Type
        </Label>
        <Input id={`edit-type-${orgId}`} name="orgType" defaultValue={org.orgType} className="h-8" disabled={pending} required />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-email-${orgId}`} className="text-[11px]">
          Contact email
        </Label>
        <Input id={`edit-email-${orgId}`} name="contactEmail" type="email" defaultValue={org.contactEmail ?? ""} className="h-8" disabled={pending} />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-phone-${orgId}`} className="text-[11px]">
          Contact phone
        </Label>
        <Input id={`edit-phone-${orgId}`} name="contactPhone" defaultValue={org.contactPhone ?? ""} className="h-8" disabled={pending} />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-states-${orgId}`} className="text-[11px]">
          States (comma-separated)
        </Label>
        <Input id={`edit-states-${orgId}`} name="states" defaultValue={org.states.join(", ")} className="h-8" disabled={pending} />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`edit-parent-${orgId}`} className="text-[11px]">
          Reports under
        </Label>
        <select
          id={`edit-parent-${orgId}`}
          name="parentOrganisationId"
          defaultValue={org.parentOrganisationId ?? ""}
          disabled={pending}
          className="h-8 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs"
        >
          <option value="">— Reports directly to VIC —</option>
          {otherOrgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      {isSuperAdmin && (
        <label className="flex items-center gap-2 text-[11px] text-foreground">
          <input type="checkbox" name="isFundingAgency" defaultChecked={org.isFundingAgency} disabled={pending} className="size-3.5" />
          Funding agency (RMF, ZBL, etc.) — hides this org and its accounts from Admin, Super Admin only
        </label>
      )}
      <div className="mt-1 flex items-center gap-2">
        <Button size="sm" type="submit" disabled={pending}>
          <Check className="size-3.5" />
          {pending ? "Saving…" : "Save"}
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => setEditing(false)} disabled={pending}>
          <X className="size-3.5" />
          Cancel
        </Button>
      </div>
    </form>
  );
}
