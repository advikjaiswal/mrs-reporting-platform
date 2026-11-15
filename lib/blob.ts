import { put, del, get } from "@vercel/blob";
import { fileTypeFromBuffer } from "file-type";

/** Checklist §7 "configure secure file uploads" — hard ceiling on what grantees can upload as evidence/supporting documents. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

/**
 * /review finding (deep-dive pass) — the check below this used to be the ONLY gate:
 * `file.type`, which is whatever Content-Type the browser (or a hand-crafted multipart
 * request) put on that part — entirely client-asserted, trivial to spoof. An attacker could
 * upload an arbitrary executable/script while just claiming "application/pdf" and sail
 * straight through the allow-list, defeating the point of having one. Real-world severity was
 * already low — the allow-list excludes text/html and image/svg+xml (the two types that can
 * carry a script AND get rendered as one by a browser), and next.config.js's global
 * `X-Content-Type-Options: nosniff` stops a browser from re-sniffing a declared Content-Type
 * into executing as HTML anyway — but the restriction itself ("only these document/media
 * types") was unenforced against anything that actually mattered (an EXE, a script, an
 * arbitrary zip/archive, a disguised payload), it just wasn't exploitable for in-browser XSS
 * specifically.
 *
 * Fixed with real content-sniffing (`file-type`, magic-byte detection, not extension/
 * Content-Type-based) on top of the existing client-declared-type check, not instead of it:
 * verified against real generated samples for every one of this app's actual allowed types
 * (pdf/jpg/png/gif/mp4/mov/docx/xlsx all sniff to the exact expected mime; legacy binary
 * .doc/.xls share one generic `application/x-cfb` compound-file signature, which is as
 * specific as magic bytes alone can get for those two). Deliberately NOT a strict
 * allow-list of its own: `file-type` can't put a signature on plain text/HTML (nothing to
 * sniff — same reason `nosniff` above is the real backstop for that case, not this), so a
 * sniff that comes back empty still falls through to the pre-existing client-type check
 * rather than being rejected — this closes "a disguised executable/archive got past the
 * allow-list by lying about its Content-Type," not "detect every possible lie." Similarly,
 * the sniffed type only has to land somewhere in the acceptable SET, not match the specific
 * declared type exactly — a PNG uploaded while declaring "application/pdf" still passes,
 * since PNG is itself one of this app's allowed types and serving it is no more dangerous
 * than serving it correctly labeled. The thing being stopped is dangerous/unexpected content
 * (an EXE, a script, an archive), not every harmless mislabeling.
 */
const ACCEPTABLE_SNIFFED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/x-cfb", // legacy binary .doc/.xls — shared compound-file container signature
]);

export class UploadValidationError extends Error {}

/**
 * Pulled out as its own function (rather than left inline in uploadDocument) so this gets a
 * real unit test (tests/upload-validation.test.ts) against real magic-byte buffers, not only
 * live manual verification — the same reasoning lib/submission-locking.ts's
 * protectCompletedSections already followed for this app's other highest-blast-radius logic.
 */
export async function validateUpload(size: number, declaredType: string, buffer: Buffer): Promise<string> {
  if (size > MAX_UPLOAD_BYTES) throw new UploadValidationError(`File is too large (${(size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed is 25 MB.`);
  const mimeType = declaredType || "application/octet-stream";
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) throw new UploadValidationError(`"${mimeType || "unknown"}" files aren't accepted. Upload a PDF, image, video, Word, or Excel file.`);

  const sniffed = await fileTypeFromBuffer(buffer);
  if (sniffed && !ACCEPTABLE_SNIFFED_MIME_TYPES.has(sniffed.mime)) {
    throw new UploadValidationError(`This file's actual content ("${sniffed.mime}") doesn't match an accepted document type.`);
  }
  return mimeType;
}

/**
 * PRD §9 — Oracle Cloud DMS is explicitly out of scope for this pass; Vercel Blob is the
 * real storage backend standing in for it. The store this project provisioned is
 * public-access only (Vercel Blob's `access: "private"` requires a store created with
 * private access from the start — switching an existing public store errors on every
 * upload; confirmed live). So the underlying blob URL is still fetchable by anyone who
 * has it, same as before — but every link OUR app renders now goes through
 * /api/attachments/[id] (checklist §7), which re-checks RBAC before redirecting, so a
 * leaked app link never bypasses access control even though a leaked raw blob URL still
 * would. Provisioning a private-access store (or a one-time dashboard change on this one,
 * if Vercel adds that later) would close that remaining gap — flagged to the user rather
 * than silently left as "private" when it isn't.
 */
export async function uploadDocument(pathPrefix: string, file: File): Promise<{ url: string; sizeBytes: number; mimeType: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = await validateUpload(file.size, file.type, buffer);

  const blob = await put(`${pathPrefix}/${Date.now()}-${file.name}`, buffer, { access: "public", addRandomSuffix: true });
  return { url: blob.url, sizeBytes: file.size, mimeType };
}

export async function readDocument(blobUrl: string) {
  return get(blobUrl, { access: "public" });
}

export async function deleteDocument(url: string): Promise<void> {
  await del(url);
}
