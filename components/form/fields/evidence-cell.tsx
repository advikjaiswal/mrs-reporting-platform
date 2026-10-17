"use client";

import { useRef, useState } from "react";
import { Paperclip, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Compact dual upload-or-hyperlink control for an Evidence column inside a repeatable table. */
export function EvidenceCell({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-1">
      <Input
        type="text"
        placeholder="Link or file note"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 min-w-[140px]"
      />
      <button
        type="button"
        title={fileName ?? "Attach a file"}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:bg-muted",
          fileName && "border-[#0ca30c] text-[#0ca30c]"
        )}
      >
        {fileName ? <Check className="size-3.5" /> : <Paperclip className="size-3.5" />}
      </button>
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="hidden"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
      />
    </div>
  );
}
