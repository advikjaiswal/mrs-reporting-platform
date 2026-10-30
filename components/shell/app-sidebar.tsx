"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PORTFOLIO_NAV, PORTFOLIO_FOOTER_NAV, partnerNav } from "./nav-config";

interface AppSidebarProps {
  brand: string;
  subBrand: string;
  variant: "portfolio" | "partner";
  orgSlug?: string;
  footer?: { initials: string; name: string; role: string };
}

export function AppSidebar({ brand, subBrand, variant, orgSlug, footer }: AppSidebarProps) {
  const pathname = usePathname();
  const nav = variant === "portfolio" ? PORTFOLIO_NAV : partnerNav(orgSlug ?? "");
  const footerNav = variant === "portfolio" ? PORTFOLIO_FOOTER_NAV : [];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-0 px-3 py-4">
        <div className="flex items-center gap-2 px-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Leaf className="size-4" />
          </div>
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold text-white">{brand}</span>
            <span className="text-xs text-sidebar-foreground/70">{subBrand}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => {
                const active = item.href === pathname || (item.href.length > 1 && pathname.startsWith(item.href + "/"));
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton render={<Link href={item.href} />} isActive={active} tooltip={item.label} className="h-auto min-h-8 py-2">
                      <item.icon />
                      <span className="whitespace-normal!">{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-2">
        {footerNav.map((item) => {
          const active = item.href === pathname;
          return (
            <SidebarMenu key={item.href}>
              <SidebarMenuItem>
                <SidebarMenuButton render={<Link href={item.href} />} isActive={active} tooltip={item.label} className="h-auto min-h-8 py-2">
                  <item.icon />
                  <span className="whitespace-normal!">{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          );
        })}
        {footer && (
          <div className="flex items-center gap-2 border-t border-sidebar-border px-2 pt-3 group-data-[collapsible=icon]:hidden">
            <Avatar className="size-8">
              <AvatarFallback className="bg-sidebar-accent text-xs text-sidebar-accent-foreground">{footer.initials}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-medium text-white">{footer.name}</span>
              <span className="text-[11px] text-sidebar-foreground/70">{footer.role}</span>
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
