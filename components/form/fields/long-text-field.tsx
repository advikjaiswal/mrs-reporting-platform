import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

export function LongTextField({ value, onChange, wordLimit, id }: { value: string; onChange: (v: string) => void; wordLimit?: number; id: string }) {
  const count = wordCount(value);
  const over = wordLimit ? count > wordLimit : false;
  const near = wordLimit ? count >= wordLimit * 0.9 && !over : false;

  return (
    <div>
      <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={5} className="w-full" />
      {wordLimit && (
        <p className={cn("mt-1 text-right text-xs tabular-nums", over ? "text-destructive" : near ? "text-[#9c6b25]" : "text-muted-foreground")}>
          {count} / {wordLimit} words
        </p>
      )}
    </div>
  );
}
