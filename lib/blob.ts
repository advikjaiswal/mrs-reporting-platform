import { put, del, get } from "@vercel/blob";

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

export class UploadValidationError extends Error {}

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
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadValidationError(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed is 25 MB.`);
  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) throw new UploadValidationError(`"${mimeType || "unknown"}" files aren't accepted. Upload a PDF, image, video, Word, or Excel file.`);

  const blob = await put(`${pathPrefix}/${Date.now()}-${file.name}`, file, { access: "public", addRandomSuffix: true });
  return { url: blob.url, sizeBytes: file.size, mimeType };
}

export async function readDocument(blobUrl: string) {
  return get(blobUrl, { access: "public" });
}

export async function deleteDocument(url: string): Promise<void> {
  await del(url);
}
