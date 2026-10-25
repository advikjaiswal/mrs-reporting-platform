"use client";

import { useRef, useState } from "react";
import { UploadCloud, FileCheck2, X, Link2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * `onUpload` is optional so this stays a drop-in no-op everywhere it was
 * already used (the public preview/demo form): omit it and picking a file
 * behaves exactly as before — display-only, nothing stored. Pass it (the
 * real authenticated form does) and a picked file is actually uploaded,
 * with the returned URL becoming the field's value, same as the existing
 * hyperlink path.
 */
export function FileUploadField({
  id,
  value,
  onChange,
  onUpload,
}: {
  id: string;
  value?: string;
  onChange?: (v: string) => void;
  onUpload?: (file: File) => Promise<string>;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    if (!onUpload) return; // demo/preview mode — unchanged behavior
    setError(null);
    setUploading(true);
    try {
      const url = await onUpload(file);
      onChange?.(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed — try again.");
      setFileName(null);
    } finally {
      setUploading(false);
    }
  }

  const hasRealUpload = Boolean(onUpload && value && fileName);

  return (
    <div className="max-w-sm space-y-2">
      <div
        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-md border border-dashed border-border bg-muted/30 px-4 py-5 text-center transition-colors hover:bg-muted/50"
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? (
          <>
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">Uploading…</span>
          </>
        ) : fileName ? (
          <>
            <FileCheck2 className="size-5 text-[#0ca30c]" />
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              {fileName}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFileName(null);
                  if (onUpload) onChange?.("");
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
      <input ref={inputRef} id={id} type="file" className="hidden" onChange={(e) => handleFileSelected(e.target.files?.[0])} />
      {error && <p className="text-[11px] text-destructive">{error}</p>}
      {!onUpload && (
        <div className="flex items-center gap-1.5">
          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
          <Input type="url" placeholder="Or paste a hyperlink" className="h-8 text-xs" value={value ?? ""} onChange={(e) => onChange?.(e.target.value)} />
        </div>
      )}
      {!onUpload && <p className="text-[11px] text-muted-foreground">Preview build: files are not uploaded or stored anywhere.</p>}
      {hasRealUpload && (
        <a href={value} target="_blank" rel="noreferrer" className="block truncate text-[11px] text-primary hover:underline">
          View uploaded file
        </a>
      )}
    </div>
  );
}
