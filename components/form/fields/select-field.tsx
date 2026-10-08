import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

export function DropdownField({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value || undefined} onValueChange={(v) => onChange(v ?? "")}>
      <SelectTrigger className="w-full max-w-sm">
        <SelectValue placeholder="Select..." />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function RadioField({ options, value, onChange, id }: { options: string[]; value: string; onChange: (v: string) => void; id: string }) {
  return (
    <RadioGroup value={value} onValueChange={(v) => onChange(v ?? "")} className="flex flex-wrap gap-4">
      {options.map((o) => (
        <div key={o} className="flex items-center gap-2">
          <RadioGroupItem value={o} id={`${id}-${o}`} />
          <Label htmlFor={`${id}-${o}`} className="text-sm font-normal">
            {o}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}
