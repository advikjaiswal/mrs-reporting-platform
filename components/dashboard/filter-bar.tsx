"use client";

import { useState } from "react";
import { RotateCcw, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { organisations } from "@/data/organisations";
import { THEMATIC_AREAS } from "@/types";

const STATES = [...new Set(organisations.flatMap((o) => o.states))].sort();
const DISTRICTS = [...new Set(organisations.flatMap((o) => o.districts))].sort();

function FilterSelect({ label, options, defaultValue = "All" }: { label: string; options: string[]; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={(v) => setValue(v ?? defaultValue)}>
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

function OrganisationFilter({ resetKey }: { resetKey: number }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(organisations.map((o) => o.id)));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const label = selected.size === organisations.length ? `All (${organisations.length} selected)` : `${selected.size} selected`;

  return (
    <div key={resetKey} className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">Organisation(s)</span>
      <Popover>
        <PopoverTrigger
          render={
            <Button variant="outline" className="w-[170px] justify-between font-normal">
              <span className="truncate">{label}</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </Button>
          }
        />
        <PopoverContent className="w-64 p-2" align="start">
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {organisations.map((o) => (
              <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                <Checkbox checked={selected.has(o.id)} onCheckedChange={() => toggle(o.id)} />
                <span className="truncate">{o.name}</span>
              </label>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function FilterBar() {
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-border bg-background px-6 py-4">
      <FilterSelect key={`year-${resetKey}`} label="Reporting Year" options={["2025–26"]} defaultValue="2025–26" />
      <OrganisationFilter resetKey={resetKey} />
      <FilterSelect key={`prog-${resetKey}`} label="Programmes / Projects" options={[]} />
      <FilterSelect key={`theme-${resetKey}`} label="Thematic Area" options={[...THEMATIC_AREAS]} />
      <FilterSelect key={`state-${resetKey}`} label="State" options={STATES} />
      <FilterSelect key={`district-${resetKey}`} label="District" options={DISTRICTS} />
      <FilterSelect key={`status-${resetKey}`} label="Project Status" options={["Ongoing", "Completed", "Extended"]} />
      <Button variant="outline" className="ml-auto" onClick={() => setResetKey((k) => k + 1)}>
        <RotateCcw className="size-3.5" />
        Reset Filters
      </Button>
    </div>
  );
}
