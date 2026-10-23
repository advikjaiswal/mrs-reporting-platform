"use client";

import { Input } from "@/components/ui/input";
import { DropdownField } from "./select-field";
import { RichTextField } from "./rich-text-field";
import { S12_WORD_LIMIT, type S12FieldType } from "@/lib/section12-config";

export function Section12Input({
  id,
  type,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  type: S12FieldType;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options?: string[];
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-foreground">
        {label}
      </label>
      {type === "textarea" ? (
        <RichTextField id={id} value={value} onChange={onChange} wordLimit={S12_WORD_LIMIT} />
      ) : type === "select" ? (
        <DropdownField options={options ?? []} value={value} onChange={onChange} />
      ) : (
        <Input
          id={id}
          type={type === "date" ? "date" : type === "number" ? "number" : type === "url" ? "url" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
