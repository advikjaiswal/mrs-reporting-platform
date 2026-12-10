"use client";

import { useEffect, useRef, useState } from "react";
import { UploadCloud, FileCheck2, X, Link2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { isAuthFailureMessage, SESSION_EXPIRED_MESSAGE } from "@/lib/text-utils";

const ATTACHMENT_ID_RE = /^\/api\/attachments\/([^/?]+)$/;

/** Live incident (2026-12-09) — "upload shows an error in Section 1." Same root cause as the
 *  save-draft crash (see real-annual-report-form.tsx's handleSaveFailure): an expired 12h
 *  session hitting this upload Server Action either gets redirected (a generic, unhelpful
 *  decode-failure message) or, once the request reaches the action, a clean but still unhelpful
 *  "Not authenticated" from requireSessionOrThrow. Either way, the raw message tells a grantee
 *  nothing actionable — this turns it into the same clear instruction. */
function friendlyUploadError(message: string): string {
  return isAuthFailureMessage(message) ? `${SESSION_EXPIRED_MESSAGE} Then try uploading again.` : message;
}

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
  onUpload?: (file: File) => Promise<{ url?: string; error?: string }>;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // `fileName` previously only got set by an in-session upload (handleFileSelected), so a
  // page reload with an already-uploaded `value` showed the empty "click to select a file"
  // state even though the attachment was safely stored — the file looked like it had never
  // been attached. Fetch its real name once per `value` so a reload shows it correctly.
  useEffect(() => {
    // No synchronous setState-on-every-value-change here: every path that actually clears
    // `value` (the remove button below) already resets `fileName` itself, synchronously, in
    // direct response to that click — not through this effect. This effect exists solely for
    // the async metadata fetch below, which setState's inside a .then(), not in the effect
    // body itself, so it isn't the cascading-render pattern react-hooks/set-state-in-effect
    // flags.
    if (!value) return;
    const match = ATTACHMENT_ID_RE.exec(value);
    if (!match) return; // a plain pasted hyperlink, not an uploaded attachment — nothing to look up
    let cancelled = false;
    fetch(`/api/attachments/${match[1]}/meta`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.filename) setFileName(data.filename);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [value]);

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    if (!onUpload) return; // demo/preview mode — unchanged behavior
    setError(null);
    setUploading(true);
    try {
      const result = await onUpload(file);
      if (result.error) {
        setError(friendlyUploadError(result.error));
        setFileName(null);
      } else if (result.url) {
        onChange?.(result.url);
      }
    } catch (e) {
      // uploadAttachmentAction returns {error} instead of throwing — this catch is only a
      // backstop for a genuinely unexpected failure (network drop, etc.), not the primary path.
      setError(friendlyUploadError(e instanceof Error ? e.message : "Upload failed — try again."));
      setFileName(null);
    } finally {
      setUploading(false);
    }
  }

  // Live-caught (RMF hierarchy verification pass, 2026-11-16) — this used to require
  // `onUpload` to be truthy, so a genuinely-stored attachment (value matching
  // ATTACHMENT_ID_RE) never showed its "View uploaded file" link, and instead showed the
  // demo-only "Preview build" message, whenever `onUpload` is omitted for a reason OTHER
  // than "this is the public demo form" — specifically, FormQuestionPanel passes no
  // onFileUpload at all when a section is locked/view-only (a Super Admin reviewing a
  // locked section, or now a master org viewing a partner's report). A real file someone
  // actually uploaded was effectively hidden from anyone looking at it read-only. Whether
  // this is a real stored attachment depends only on the value's own shape, not on whether
  // upload is currently allowed.
  const hasRealUpload = Boolean(value && ATTACHMENT_ID_RE.test(value));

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
        ) : hasRealUpload ? (
          <>
            <FileCheck2 className="size-5 text-[#0ca30c]" />
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              {fileName ?? "Attached file"}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFileName(null);
                  onChange?.("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </span>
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
      {!onUpload && !hasRealUpload && (
        <div className="flex items-center gap-1.5">
          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
          <Input type="url" placeholder="Or paste a hyperlink" className="h-8 text-xs" value={value ?? ""} onChange={(e) => onChange?.(e.target.value)} />
        </div>
      )}
      {!onUpload && !hasRealUpload && <p className="text-[11px] text-muted-foreground">Preview build: files are not uploaded or stored anywhere.</p>}
      {hasRealUpload && (
        <a href={value} target="_blank" rel="noreferrer" className="block truncate text-[11px] text-primary hover:underline">
          View uploaded file
        </a>
      )}
    </div>
  );
}
