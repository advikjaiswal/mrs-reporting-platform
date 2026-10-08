import { Input } from "@/components/ui/input";
import type { FormFieldType } from "@/types";

interface SimpleInputProps {
  type: Extract<FormFieldType, "text" | "number" | "currency" | "date">;
  value: string;
  onChange: (value: string) => void;
  id: string;
}

export function SimpleInput({ type, value, onChange, id }: SimpleInputProps) {
  if (type === "currency") {
    return (
      <div className="relative max-w-xs">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
        <Input id={id} type="number" inputMode="decimal" className="pl-6" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" />
      </div>
    );
  }
  if (type === "number") {
    return (
      <Input id={id} type="number" inputMode="numeric" className="max-w-xs" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" />
    );
  }
  if (type === "date") {
    return <Input id={id} type="date" className="max-w-xs" value={value} onChange={(e) => onChange(e.target.value)} />;
  }
  return <Input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} />;
}
