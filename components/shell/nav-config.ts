import { formSections } from "@/data/form-sections";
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

const sectionTitle = (id: string) => formSections.find((section) => section.id === id)!.title;
const outcomesAndImpactTitle = `${sectionTitle("a5")} / ${sectionTitle("a6")}`;

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const PORTFOLIO_NAV: NavItem[] = [
  { label: "Portfolio Overview", href: "/portfolio", icon: LayoutDashboard },
  { label: "Organisations", href: "/organisations", icon: Building2 },
  { label: "Programmes / Projects", href: "/programmes", icon: FolderKanban },
  { label: sectionTitle("a2"), href: "/financials", icon: Landmark },
  { label: sectionTitle("a4"), href: "/outputs", icon: Target },
  { label: outcomesAndImpactTitle, href: "/outcomes-impact", icon: TrendingUp },
  { label: "Geographic View", href: "/geographic-view", icon: Map },
  { label: sectionTitle("a12"), href: "/sustainability-risk", icon: ShieldAlert },
  { label: sectionTitle("a14"), href: "/sdg-alignment", icon: Globe2 },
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
    { label: sectionTitle("a1"), href: `${base}/grant-details`, icon: FileText },
    { label: sectionTitle("a2"), href: `${base}/financials`, icon: Landmark },
    { label: sectionTitle("a4"), href: `${base}/outputs`, icon: Target },
    { label: outcomesAndImpactTitle, href: `${base}/outcomes-impact`, icon: TrendingUp },
    { label: sectionTitle("a11"), href: `${base}/theory-of-change`, icon: GitBranch },
    { label: sectionTitle("a12"), href: `${base}/sustainability-risk`, icon: ShieldAlert },
    { label: sectionTitle("a8"), href: `${base}/additionality`, icon: Lightbulb },
    { label: sectionTitle("a14"), href: `${base}/sdg-alignment`, icon: Globe2 },
    { label: "MCA Compliance", href: `${base}/mca-compliance`, icon: FileCheck2 },
    { label: sectionTitle("a15"), href: `${base}/documents`, icon: FileStack },
    { label: "Submissions", href: `${base}/submissions`, icon: ClipboardList },
  ];
}

/** The tab-bar items visible under the org header — a subset of the sidebar, full-depth in Phase 1. */
export function partnerTabs(orgSlug: string): NavItem[] {
  const base = `/organisations/${orgSlug}`;
  return [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: sectionTitle("a2"), href: `${base}/financials`, icon: Landmark },
    { label: sectionTitle("a4"), href: `${base}/outputs`, icon: Target },
    { label: outcomesAndImpactTitle, href: `${base}/outcomes-impact`, icon: TrendingUp },
    { label: sectionTitle("a12"), href: `${base}/sustainability-risk`, icon: ShieldAlert },
    { label: sectionTitle("a14"), href: `${base}/sdg-alignment`, icon: Globe2 },
    { label: "MCA Compliance", href: `${base}/mca-compliance`, icon: FileCheck2 },
    { label: sectionTitle("a15"), href: `${base}/documents`, icon: FileStack },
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
