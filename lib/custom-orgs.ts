import { getOrgBySlug } from "@/data/selectors";
import type { ThematicArea } from "@/types";

const REGISTRY_KEY = "mrs-custom-orgs";

export interface CustomOrgRecord {
  id: string;
  slug: string;
  name: string;
  thematicAreas: ThematicArea[];
  states: string[];
  reportingYear: string;
  createdAt: string;
}

export function slugify(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "organisation"
  );
}

export function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "");
  return letters.join("") || "NA";
}

export function readCustomOrgs(): CustomOrgRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY);
    return raw ? (JSON.parse(raw) as CustomOrgRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCustomOrgs(orgs: CustomOrgRecord[]) {
  try {
    window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(orgs));
  } catch {
    // ignore — localStorage may be unavailable
  }
}

export function getCustomOrgBySlug(slug: string): CustomOrgRecord | null {
  return readCustomOrgs().find((o) => o.slug === slug) ?? null;
}

/**
 * Registers a brand-new (non-seed) organisation from the public intake form.
 * Idempotent on the generated slug — re-submitting the same name resumes the
 * same record (and its in-progress draft) instead of creating a duplicate.
 */
export function registerCustomOrg(input: {
  name: string;
  thematicAreas: ThematicArea[];
  states: string[];
  reportingYear: string;
}): CustomOrgRecord {
  const baseSlug = slugify(input.name);
  const existing = readCustomOrgs();

  let slug = baseSlug;
  let suffix = 2;
  while (existing.some((o) => o.slug === slug && o.name !== input.name) || getOrgBySlug(slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const already = existing.find((o) => o.slug === slug);
  if (already) return already;

  const record: CustomOrgRecord = {
    id: `custom-${slug}`,
    slug,
    name: input.name.trim(),
    thematicAreas: input.thematicAreas,
    states: input.states,
    reportingYear: input.reportingYear,
    createdAt: new Date().toISOString(),
  };

  writeCustomOrgs([...existing, record]);
  return record;
}
