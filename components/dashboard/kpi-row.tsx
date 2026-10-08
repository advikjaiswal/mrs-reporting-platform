import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function KpiRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8", className)}>{children}</div>;
}
