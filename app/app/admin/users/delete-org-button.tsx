"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteOrganisationAction } from "../actions";

/** Client follow-up round 3 — deleteOrganisationAction is no longer Super-Admin-only (opened
 *  to every canManageUsers role, since restricting it was the actual "can't delete" bug for
 *  VIC's day-to-day VIC_ADMIN accounts). Given more roles can now trigger something this
 *  destructive, the confirmation is upgraded from a single window.confirm to typing the exact
 *  org name — proportionate to the wider reach, not to the action itself (which hasn't changed). */
export function DeleteOrgButton({ orgId, orgName }: { orgId: string; orgName: string }) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteOrganisationAction(orgId);
      if (result.error) {
        toast.error("Couldn't delete", { description: result.error });
      } else {
        toast.success(`"${orgName}" deleted`);
        setOpen(false);
      }
      setConfirmText("");
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Button size="sm" variant="destructive" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &quot;{orgName}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the organisation and every user, submission, and document under it. This can&apos;t be
            undone. Type <strong>{orgName}</strong> below to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder={orgName} autoFocus />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending || confirmText !== orgName} onClick={handleDelete}>
            {pending ? "Deleting…" : "Permanently delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
