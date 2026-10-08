import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Landmark,
  Target,
  TrendingUp,
  Map,
  ShieldAlert,
  Globe2,
  FileCheck2,
  FileStack,
  ClipboardList,
  FileBarChart,
  Settings,
  FileText,
  GitBranch,
  Lightbulb,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const PORTFOLIO_NAV: NavItem[] = [
  { label: "Portfolio Overview", href: "/portfolio", icon: LayoutDashboard },
  { label: "Organisations", href: "/organisations", icon: Building2 },
  { label: "Programmes / Projects", href: "/programmes", icon: FolderKanban },
  { label: "Financials", href: "/financials", icon: Landmark },
  { label: "Outputs", href: "/outputs", icon: Target },
  { label: "Outcomes & Impact", href: "/outcomes-impact", icon: TrendingUp },
  { label: "Geographic View", href: "/geographic-view", icon: Map },
  { label: "Sustainability & Risk", href: "/sustainability-risk", icon: ShieldAlert },
  { label: "SDG Alignment", href: "/sdg-alignment", icon: Globe2 },
  { label: "MCA Compliance", href: "/mca-compliance", icon: FileCheck2 },
  { label: "Documents", href: "/documents", icon: FileStack },
  { label: "Submissions", href: "/submissions", icon: ClipboardList },
  { label: "Reports", href: "/reports", icon: FileBarChart },
];

export const PORTFOLIO_FOOTER_NAV: NavItem[] = [{ label: "Settings", href: "/settings", icon: Settings }];

export function partnerNav(orgSlug: string): NavItem[] {
  const base = `/organisations/${orgSlug}`;
  return [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: "Grant Details", href: `${base}/grant-details`, icon: FileText },
    { label: "Financials", href: `${base}/financials`, icon: Landmark },
    { label: "Outputs", href: `${base}/outputs`, icon: Target },
    { label: "Outcomes & Impact", href: `${base}/outcomes-impact`, icon: TrendingUp },
    { label: "Theory of Change", href: `${base}/theory-of-change`, icon: GitBranch },
    { label: "Sustainability & Risk", href: `${base}/sustainability-risk`, icon: ShieldAlert },
    { label: "Additionality", href: `${base}/additionality`, icon: Lightbulb },
    { label: "SDG Alignment", href: `${base}/sdg-alignment`, icon: Globe2 },
    { label: "MCA Compliance", href: `${base}/mca-compliance`, icon: FileCheck2 },
    { label: "Documents", href: `${base}/documents`, icon: FileStack },
    { label: "Submissions", href: `${base}/submissions`, icon: ClipboardList },
  ];
}

/** The tab-bar items visible under the org header — a subset of the sidebar, full-depth in Phase 1. */
export function partnerTabs(orgSlug: string): NavItem[] {
  const base = `/organisations/${orgSlug}`;
  return [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: "Financials", href: `${base}/financials`, icon: Landmark },
    { label: "Outputs", href: `${base}/outputs`, icon: Target },
    { label: "Outcomes & Impact", href: `${base}/outcomes-impact`, icon: TrendingUp },
    { label: "Sustainability & Risk", href: `${base}/sustainability-risk`, icon: ShieldAlert },
    { label: "SDG Alignment", href: `${base}/sdg-alignment`, icon: Globe2 },
    { label: "MCA Compliance", href: `${base}/mca-compliance`, icon: FileCheck2 },
    { label: "Documents", href: `${base}/documents`, icon: FileStack },
  ];
}

export const FULL_DEPTH_PARTNER_SEGMENTS = new Set([
  "",
  "financials",
  "outputs",
  "outcomes-impact",
  "sustainability-risk",
  "sdg-alignment",
  "mca-compliance",
  "documents",
]);
