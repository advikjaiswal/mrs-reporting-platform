"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Leaf, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { registerCustomOrg } from "@/lib/custom-orgs";
import { THEMATIC_AREAS } from "@/types";
import type { ThematicArea } from "@/types";

const REPORTING_YEARS = ["2025–26", "2024–25"];

export default function AnnualReportStartPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [thematicArea, setThematicArea] = useState<ThematicArea>("Conservation & Restoration");
  const [states, setStates] = useState("");
  const [reportingYear, setReportingYear] = useState(REPORTING_YEARS[0]);
  const [error, setError] = useState("");

  function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter your organisation's name to continue.");
      return;
    }
    const record = registerCustomOrg({
      name: name.trim(),
      thematicAreas: [thematicArea],
      states: states.split(",").map((s) => s.trim()).filter(Boolean),
      reportingYear,
    });
    router.push(`/annual-report/${record.slug}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border px-6 py-3">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Leaf className="size-3.5" />
        </div>
        <p className="text-sm font-semibold text-foreground">Annual Impact Reporting FY 2025–26</p>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <form onSubmit={handleStart} className="w-full max-w-lg space-y-5 rounded-lg border border-border bg-card p-6 sm:p-8">
          <div className="space-y-1.5 text-center">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">Start Your Annual Impact Assessment Report</h1>
            <p className="text-sm text-muted-foreground">Tell us who you are, then fill in your organisation&apos;s impact details.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-name">Organisation name</Label>
            <Input
              id="org-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Deccan Farmers' Alliance"
              autoFocus
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="thematic-area">Primary thematic area</Label>
            <Select value={thematicArea} onValueChange={(v) => setThematicArea(v as ThematicArea)}>
              <SelectTrigger id="thematic-area" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEMATIC_AREAS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="states">State(s) of operation</Label>
            <Input id="states" value={states} onChange={(e) => setStates(e.target.value)} placeholder="e.g. Maharashtra, Karnataka" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reporting-year">Reporting year</Label>
            <Select value={reportingYear} onValueChange={(v) => v && setReportingYear(v)}>
              <SelectTrigger id="reporting-year" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORTING_YEARS.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" className="w-full">
            Start Annual Report
            <ArrowRight className="size-4" />
          </Button>

          <p className="text-center text-[11px] text-muted-foreground">
            Your answers save automatically in this browser as you go. You can close this tab and come back any time using the same link.
          </p>
        </form>
      </div>
    </div>
  );
}
