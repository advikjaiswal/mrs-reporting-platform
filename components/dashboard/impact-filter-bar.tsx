"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { RotateCcw, ChevronDown, GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

function FilterField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={(v) => onChange(v ?? "All")}>
        <SelectTrigger className="w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * The Impact Dashboard's global filter bar — "Global filters: Financial year, organisation,
 * programme, geography, grant type and project status." Every control pushes a real URL
 * search param; the server component re-runs getImpactDashboardData's filtering against only
 * the matching rows, so every chart, the comparison panel, and the exports all agree with
 * what's on screen. `showOrgFilter` is false on an org-scoped page (already one org) and true
 * on the portfolio-wide page.
 */
export function ImpactFilterBar({
  showOrgFilter,
  organisations,
  states,
  programmes,
  grantTypes,
  projectStatuses,
  years,
}: {
  showOrgFilter?: boolean;
  organisations?: { slug: string; name: string }[];
  states: string[];
  programmes: string[];
  grantTypes: string[];
  projectStatuses: string[];
  years: string[];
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

  function toggleMulti(key: string, value: string) {
    const current = new Set((searchParams.get(key) ?? "").split(",").filter(Boolean));
    if (current.has(value)) current.delete(value);
    else current.add(value);
    setParam(key, current.size > 0 ? [...current].join(",") : "All");
  }

  const year = searchParams.get("fy") ?? "All";
  const state = searchParams.get("state") ?? "All";
  const programme = searchParams.get("programme") ?? "All";
  const grantType = searchParams.get("grantType") ?? "All";
  const projectStatus = searchParams.get("projectStatus") ?? "All";
  const selectedOrgs = new Set((searchParams.get("orgs") ?? "").split(",").filter(Boolean));
  const compare = searchParams.get("compare") === "1";

  const hasFilters = year !== "All" || state !== "All" || programme !== "All" || grantType !== "All" || projectStatus !== "All" || selectedOrgs.size > 0;

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-border bg-background px-6 py-3">
      <FilterField label="Financial Year" value={year} options={years} onChange={(v) => setParam("fy", v)} />
      {showOrgFilter && organisations && (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Organisation(s)</span>
          <Popover>
            <PopoverTrigger
              render={
                <Button variant="outline" className="w-[170px] justify-between font-normal">
                  <span className="truncate">{selectedOrgs.size === 0 ? "All organisations" : `${selectedOrgs.size} selected`}</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </Button>
              }
            />
            <PopoverContent className="w-64 p-2" align="start">
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {organisations.map((o) => (
                  <label key={o.slug} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox checked={selectedOrgs.has(o.slug)} onCheckedChange={() => toggleMulti("orgs", o.slug)} />
                    <span className="truncate">{o.name}</span>
                  </label>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )}
      <FilterField label="Programme" value={programme} options={programmes} onChange={(v) => setParam("programme", v)} />
      <FilterField label="Geography (State)" value={state} options={states} onChange={(v) => setParam("state", v)} />
      <FilterField label="Grant Type" value={grantType} options={grantTypes} onChange={(v) => setParam("grantType", v)} />
      <FilterField label="Project Status" value={projectStatus} options={projectStatuses} onChange={(v) => setParam("projectStatus", v)} />

      <div className="ml-auto flex items-center gap-2">
        {showOrgFilter && (
          <Button variant={compare ? "default" : "outline"} size="sm" onClick={() => setParam("compare", compare ? "All" : "1")}>
            <GitCompareArrows className="size-3.5" />
            {compare ? "Exit Comparison" : "Compare Organisations"}
          </Button>
        )}
        {hasFilters && (
          <Button variant="outline" size="sm" onClick={() => router.push(pathname)}>
            <RotateCcw className="size-3.5" />
            Reset Filters
          </Button>
        )}
      </div>
    </div>
  );
}
