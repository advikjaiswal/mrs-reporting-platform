"use client";

import { useRef, useState } from "react";
import { Paperclip, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Compact dual upload-or-hyperlink control for an Evidence column inside a repeatable table.
 * `onUpload` is optional for the same reason FileUploadField's is: omit it and the paperclip
 * stays a no-op display-only stub (the public preview form); the real authenticated form
 * always passes it, and a successful upload replaces the cell's value with the real,
 * RBAC-checked `/api/attachments/[id]` URL — previously this button only set local display
 * state and never actually saved or uploaded anything.
 */
export function EvidenceCell({
  id,
  value,
  onChange,
  onUpload,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onUpload?: (file: File) => Promise<{ url?: string; error?: string }>;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasUploadedFile = Boolean(onUpload && value);

  async function handleFileSelected(file: File | undefined) {
    if (!file || !onUpload) return;
    setError(null);
    setUploading(true);
    try {
      const result = await onUpload(file);
      if (result.error) setError(result.error);
      else if (result.url) onChange(result.url);
    } catch (e) {
      // uploadAttachmentAction returns {error} instead of throwing — this catch is only a
      // backstop for a genuinely unexpected failure, not the primary path.
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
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
          title={uploading ? "Uploading…" : onUpload ? "Attach a file" : "Preview build: file upload not available here"}
          onClick={() => inputRef.current?.click()}
          disabled={uploading || !onUpload}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50",
            hasUploadedFile && "border-[#0ca30c] text-[#0ca30c]"
          )}
        >
          {uploading ? <Loader2 className="size-3.5 animate-spin" /> : hasUploadedFile ? <Check className="size-3.5" /> : <Paperclip className="size-3.5" />}
        </button>
        <input ref={inputRef} id={id} type="file" className="hidden" onChange={(e) => handleFileSelected(e.target.files?.[0])} />
      </div>
      {error && <p className="mt-0.5 text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
