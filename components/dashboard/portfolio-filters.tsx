"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { RotateCcw, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

/**
 * Checklist §6 "Implement filters for reporting year, tier and project" — plus the
 * client's own follow-up request: "visualise/compile a certain set of submitted
 * information within one organisation or within multiple organisations." Every
 * control here pushes a real URL search param, and the server component re-runs
 * getPortfolioKpis/getPortfolioChartData against only the matching organisations —
 * none of this is decorative, and the Export CSV link carries the same params so a
 * download always matches what's on screen.
 */
export function PortfolioFilters({
  themes,
  tiers,
  years,
  organisations,
}: {
  themes: string[];
  tiers: { value: string; label: string }[];
  years: { value: string; label: string }[];
  organisations: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "All") params.delete(key);
    else params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  const theme = searchParams.get("theme") ?? "All";
  const tier = searchParams.get("tier") ?? "All";
  const year = searchParams.get("year") ?? "All";
  const selectedOrgs = new Set((searchParams.get("orgs") ?? "").split(",").filter(Boolean));
  const hasFilters = theme !== "All" || tier !== "All" || year !== "All" || selectedOrgs.size > 0;

  function toggleOrg(slug: string) {
    const next = new Set(selectedOrgs);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    setParam("orgs", next.size > 0 ? [...next].join(",") : "All");
  }

  const orgLabel = selectedOrgs.size === 0 ? "All organisations" : `${selectedOrgs.size} selected`;

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-border bg-background px-6 py-3">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">Reporting Year</span>
        <Select value={year} onValueChange={(v) => setParam("year", v ?? "All")}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All years</SelectItem>
            {years.map((y) => (
              <SelectItem key={y.value} value={y.value}>
                {y.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">Grantee Tier</span>
        <Select value={tier} onValueChange={(v) => setParam("tier", v ?? "All")}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All tiers</SelectItem>
            {tiers.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">Thematic Area / Project</span>
        <Select value={theme} onValueChange={(v) => setParam("theme", v ?? "All")}>
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All thematic areas</SelectItem>
            {themes.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">Organisation(s)</span>
        <Popover>
          <PopoverTrigger
            render={
              <Button variant="outline" className="w-[190px] justify-between font-normal">
                <span className="truncate">{orgLabel}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            }
          />
          <PopoverContent className="w-64 p-2" align="start">
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {organisations.map((o) => (
                <label key={o.slug} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                  <Checkbox checked={selectedOrgs.has(o.slug)} onCheckedChange={() => toggleOrg(o.slug)} />
                  <span className="truncate">{o.name}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {hasFilters && (
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => router.push(pathname)}>
          <RotateCcw className="size-3.5" />
          Reset Filters
        </Button>
      )}
    </div>
  );
}
