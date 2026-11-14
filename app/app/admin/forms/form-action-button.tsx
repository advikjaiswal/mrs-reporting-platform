"use client";

import { useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type ActionResult = { error?: string };

/**
 * /investigate finding — every button here used to be a bare <form action={fn}> relying on
 * error.tsx, which in production only ever shows a redacted, unreadable message (same root
 * cause as the admin/actions.ts fix from an earlier round). This reads the action's returned
 * {error} directly instead, the same way VerifyOrgButton/ToggleActiveButton etc. already do
 * on the Users page.
 *
 * `withFormData` pulls a real FormData from the clicked button's associated <form> (via the
 * native `form` attribute, which resolves even for a button that isn't a DOM descendant of
 * that form — see the scattered-fields trick in page.tsx) for actions that read form fields;
 * actions that take no further input (move/remove) just get called with an empty FormData,
 * which they ignore since they don't declare that parameter.
 */
export function FormActionButton({
  action,
  confirmText,
  withFormData,
  resetFormOnSuccess,
  children,
  ...props
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  confirmText?: string;
  withFormData?: boolean;
  resetFormOnSuccess?: boolean;
  children: ReactNode;
} & Omit<React.ComponentProps<typeof Button>, "onClick" | "type">) {
  const [pending, startTransition] = useTransition();

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (confirmText && !window.confirm(confirmText)) return;
    const form = e.currentTarget.form;
    const formData = withFormData && form ? new FormData(form) : new FormData();
    startTransition(async () => {
      const result = await action(formData);
      if (result?.error) toast.error("Couldn't complete that", { description: result.error });
      else if (resetFormOnSuccess) form?.reset();
    });
  }

  return (
    <Button {...props} type="button" onClick={handleClick} disabled={pending || props.disabled}>
      {children}
    </Button>
  );
}
