import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "./app-sidebar";

interface AppShellProps {
  brand: string;
  subBrand: string;
  variant: "portfolio" | "partner";
  orgSlug?: string;
  footer?: { initials: string; name: string; role: string };
  children: ReactNode;
}

export function AppShell({ brand, subBrand, variant, orgSlug, footer, children }: AppShellProps) {
  return (
    <SidebarProvider>
      <AppSidebar brand={brand} subBrand={subBrand} variant={variant} orgSlug={orgSlug} footer={footer} />
      <SidebarInset>
        <div className="flex items-center gap-2 border-b border-border px-4 py-2 md:hidden">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5" />
          <span className="text-sm font-medium">{brand}</span>
        </div>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
