import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Building2, ClipboardList, Bell, Users, FileCog, ShieldCheck, FileCheck2, FileEdit, FileStack, BarChart3, Settings } from "lucide-react";
import type { Role } from "@prisma/client";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * PRD §4 — each role sees a different nav, not just different data behind the same nav.
 * Review item #7 — user/account administration is Admin (VIC_ADMIN) and Super Admin only;
 * Partner Org accounts never get any user-management nav entry, regardless of role.
 */
export function navForRole(role: Role, orgSlug?: string, isMasterOrg?: boolean): { main: NavItem[]; admin: NavItem[] } {
  if (role === "PARTNER_ORG" && orgSlug && isMasterOrg) {
    // Org hierarchy (2026-11-16) — a master org (e.g. RMF over its 60 partners) gets the
    // portfolio-wide views too, same shape as VIC staff's nav below; orgScopeWhere already
    // scopes every one of those pages to this account's own org + its direct children, so
    // reusing them here needs no separate "mini portfolio" pages. "Annual Report" is added
    // back in because, unlike VIC staff, a master org still files its own report.
    return {
      main: [
        { label: "Overview", href: `/app/organisations/${orgSlug}`, icon: LayoutDashboard },
        { label: "Portfolio Overview", href: "/app/portfolio", icon: Building2 },
        { label: "Impact Dashboard", href: "/app/dashboard", icon: BarChart3 },
        { label: "My Partners", href: "/app/organisations", icon: ClipboardList },
        { label: "Annual Report", href: `/app/report/${orgSlug}`, icon: FileEdit },
        { label: "Documents", href: "/app/documents", icon: FileStack },
        { label: "Compliance", href: "/app/compliance", icon: FileCheck2 },
        { label: "Notifications", href: "/app/notifications", icon: Bell },
        { label: "Settings", href: "/app/settings", icon: Settings },
      ],
      admin: [],
    };
  }

  if (role === "PARTNER_ORG" && orgSlug) {
    return {
      main: [
        { label: "Overview", href: `/app/organisations/${orgSlug}`, icon: LayoutDashboard },
        { label: "Impact Dashboard", href: `/app/organisations/${orgSlug}/dashboard`, icon: BarChart3 },
        { label: "Annual Report", href: `/app/report/${orgSlug}`, icon: FileEdit },
        { label: "Documents", href: `/app/organisations/${orgSlug}/documents`, icon: FileStack },
        { label: "Compliance", href: "/app/compliance", icon: FileCheck2 },
        { label: "Notifications", href: "/app/notifications", icon: Bell },
        { label: "Settings", href: "/app/settings", icon: Settings },
      ],
      admin: [],
    };
  }

  const main: NavItem[] = [
    { label: "Portfolio Overview", href: "/app/portfolio", icon: LayoutDashboard },
    { label: "Impact Dashboard", href: "/app/dashboard", icon: BarChart3 },
    { label: "Organisations", href: "/app/organisations", icon: Building2 },
    { label: "Submissions", href: "/app/submissions", icon: ClipboardList },
    { label: "Documents", href: "/app/documents", icon: FileStack },
    { label: "Compliance", href: "/app/compliance", icon: FileCheck2 },
    { label: "Notifications", href: "/app/notifications", icon: Bell },
    { label: "Settings", href: "/app/settings", icon: Settings },
  ];

  const admin: NavItem[] =
    role === "SUPER_ADMIN"
      ? [
          { label: "Users", href: "/app/admin/users", icon: Users },
          { label: "Form Builder", href: "/app/admin/forms", icon: FileCog },
          { label: "Audit Log", href: "/app/admin/audit", icon: ShieldCheck },
        ]
      : role === "VIC_ADMIN"
        ? [{ label: "Users", href: "/app/admin/users", icon: Users }]
        : [];

  return { main, admin };
}

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  VIC_ADMIN: "VIC Admin",
  ZBL: "ZBL",
  RMF: "RMF",
  PARTNER_ORG: "Partner Organisation",
};
