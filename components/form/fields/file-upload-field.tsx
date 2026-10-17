"use client";

import { useRef, useState } from "react";
import { UploadCloud, FileCheck2, X, Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";

export function FileUploadField({ id, value, onChange }: { id: string; value?: string; onChange?: (v: string) => void }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="max-w-sm space-y-2">
      <div
        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-md border border-dashed border-border bg-muted/30 px-4 py-5 text-center transition-colors hover:bg-muted/50"
        onClick={() => inputRef.current?.click()}
      >
        {fileName ? (
          <>
            <FileCheck2 className="size-5 text-[#0ca30c]" />
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              {fileName}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFileName(null);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </span>
          </>
        ) : (
          <>
            <UploadCloud className="size-5 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">Click to select a file</span>
            <span className="text-[11px] text-muted-foreground">PDF, image, or document</span>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="hidden"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
      />
      <div className="flex items-center gap-1.5">
        <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
        <Input
          type="url"
          placeholder="Or paste a hyperlink"
          className="h-8 text-xs"
          value={value ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
        />
      </div>
      <p className="text-[11px] text-muted-foreground">Preview build: files are not uploaded or stored anywhere.</p>
    </div>
  );
}
