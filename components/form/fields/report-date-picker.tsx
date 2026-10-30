"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { formatReportDate, parseReportDate } from "@/lib/report-dates";

export function ReportDatePicker({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = parseReportDate(value);
  return (
    <div className="space-y-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button id={id} type="button" variant="outline" className="w-full justify-start font-normal" aria-label={`${label}: ${selected ? formatReportDate(selected) : value || "DD/MM/YYYY"}`} />}>
          <CalendarIcon className="size-4" />
          {selected ? formatReportDate(selected) : value || "DD/MM/YYYY"}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start" aria-label={`${label} calendar`}>
          <Calendar mode="single" selected={selected} defaultMonth={selected} captionLayout="dropdown" startMonth={new Date(1950, 0)} endMonth={new Date(new Date().getFullYear() + 10, 11)} onSelect={(date) => { onChange(date ? formatReportDate(date) : ""); setOpen(false); }} />
          {value && <Button type="button" variant="ghost" size="sm" className="m-2" onClick={() => { onChange(""); setOpen(false); }}>Clear date</Button>}
        </PopoverContent>
      </Popover>
      <p className="text-[11px] text-muted-foreground">DD/MM/YYYY</p>
    </div>
  );
}
