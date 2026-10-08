import { Checkbox } from "@/components/ui/checkbox";

export function CheckboxField({ checked, onChange, id, label }: { checked: boolean; onChange: (v: boolean) => void; id: string; label?: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(c) => onChange(c === true)} />
      {label && <span className="text-sm text-foreground">{label}</span>}
    </label>
  );
}
