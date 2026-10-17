"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function MultiSelectField({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);

  function toggle(option: string) {
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button id={id} variant="outline" className="w-full max-w-md justify-between font-normal">
            <span className="truncate text-left">{value.length > 0 ? value.join(", ") : "Select..."}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        }
      />
      <PopoverContent className="w-[min(28rem,90vw)] p-0" align="start">
        <div className="max-h-72 overflow-y-auto p-1.5">
          {options.map((o) => (
            <label
              key={o}
              htmlFor={`${id}-${o}`}
              className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              <Checkbox id={`${id}-${o}`} checked={value.includes(o)} onCheckedChange={() => toggle(o)} className="mt-0.5" />
              <span className="leading-snug text-foreground">{o}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
