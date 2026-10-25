"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/**
 * Checklist §6 "Implement filters for reporting year, tier and project" —
 * unlike the decorative FilterBar on the mock dashboard, these actually
 * narrow the data: each change pushes a new URL search param, and the
 * server component re-runs getPortfolioKpis/getPortfolioChartData against
 * only the matching organisations.
 */
export function PortfolioFilters({
  themes,
  tiers,
  years,
}: {
  themes: string[];
  tiers: { value: string; label: string }[];
  years: { value: string; label: string }[];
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
  const hasFilters = theme !== "All" || tier !== "All" || year !== "All";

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
      {hasFilters && (
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => router.push(pathname)}>
          <RotateCcw className="size-3.5" />
          Reset Filters
        </Button>
      )}
    </div>
  );
}
