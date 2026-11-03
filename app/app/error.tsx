"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Catches any uncaught error under /app/* — most commonly a Server Action throwing a
 * deliberate, expected validation/permission message (e.g. deleteUserAction refusing to
 * remove an account with real audit history). Without this boundary, Next's default
 * behavior is a bare "This page couldn't load" screen with no indication of what actually
 * went wrong — the thrown message, which was written to be read by the person who triggered
 * the action, never reached them. This renders that message directly instead.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md space-y-4 text-center">
        <AlertTriangle className="mx-auto size-8 text-destructive" />
        <p className="text-sm text-foreground">{error.message || "Something went wrong."}</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
