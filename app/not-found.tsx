import Link from "next/link";
import { CompassIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <CompassIcon className="size-5 text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">That route doesn&apos;t exist in this build.</p>
      </div>
      <Button render={<Link href="/portfolio" />} nativeButton={false}>
        Back to Portfolio Overview
      </Button>
    </div>
  );
}
