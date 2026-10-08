"use client";

import { useRef, useState } from "react";
import { UploadCloud, FileCheck2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FileUploadField({ id }: { id: string }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <div
        className="flex max-w-sm cursor-pointer flex-col items-center gap-1.5 rounded-md border border-dashed border-border bg-muted/30 px-4 py-5 text-center transition-colors hover:bg-muted/50"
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
      <p className="mt-1.5 text-[11px] text-muted-foreground">Preview build — files are not uploaded or stored anywhere.</p>
    </div>
  );
}
