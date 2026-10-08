"use client";

import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { previewToast } from "@/lib/preview-toast";

interface PreviewActionButtonProps {
  label: string;
  children: ReactNode;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
}

export function PreviewActionButton({ label, children, variant = "outline", size, className }: PreviewActionButtonProps) {
  return (
    <Button variant={variant} size={size} className={className} onClick={() => previewToast(label)}>
      {children}
    </Button>
  );
}
