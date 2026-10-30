"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { StickyNote, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/**
 * VIC/Rainmatter-side-only notes on a grantee's submission — requested so the team can
 * jot context (follow-ups, concerns, reminders) without it ever reaching the grantee or
 * any export. Only rendered for non-PARTNER_ORG roles by the caller.
 */
export function InternalNotesCard({ initialNotes, onSave }: { initialNotes: string; onSave: (notes: string) => Promise<void> }) {
  const [notes, setNotes] = useState(initialNotes);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      try {
        await onSave(notes);
        toast.success("Internal note saved");
      } catch (e) {
        toast.error("Couldn't save note", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/50 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
        <StickyNote className="size-3.5" />
        Internal Notes — visible to VIC/Rainmatter staff only, never shared with this organisation
      </div>
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="e.g. follow up on the FUC discrepancy before next quarter's review…"
        rows={3}
        className="bg-background text-sm"
      />
      <div className="mt-2 flex justify-end">
        <Button size="sm" variant="outline" onClick={handleSave} disabled={pending || notes === initialNotes}>
          <Save className="size-3.5" />
          Save Note
        </Button>
      </div>
    </div>
  );
}
