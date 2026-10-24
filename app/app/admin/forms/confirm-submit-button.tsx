"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Wraps a destructive form submit with a native confirm() — enough friction for an admin power-tool page without pulling in the full AlertDialog machinery. */
export function ConfirmSubmitButton({ confirmText, children, ...props }: { confirmText: string; children: ReactNode } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
