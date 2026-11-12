"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updateUserEmailAction } from "../actions";

/** Client follow-up — "Could you please update this as well?" (three VIC staff emails).
 *  A one-off script isn't the right fix for "someone's email changed" — this is a real,
 *  recurring admin need, so it's a proper inline edit rather than a DB migration. */
export function EditableEmailCell({ userId, email }: { userId: string; email: string }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(email);
  const [pending, startTransition] = useTransition();

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(email);
          setEditing(true);
        }}
        className="group flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        {email}
        <Pencil className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </button>
    );
  }

  function handleSave() {
    startTransition(async () => {
      try {
        await updateUserEmailAction(userId, value);
        toast.success("Email updated");
        setEditing(false);
      } catch (e) {
        toast.error("Couldn't update email", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        type="email"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={pending}
        className="h-7 w-48 text-xs"
        autoFocus
      />
      <Button size="icon-xs" variant="ghost" onClick={handleSave} disabled={pending} title="Save">
        <Check className="size-3.5 text-[#0ca30c]" />
      </Button>
      <Button size="icon-xs" variant="ghost" onClick={() => setEditing(false)} disabled={pending} title="Cancel">
        <X className="size-3.5" />
      </Button>
    </div>
  );
}
