import { put, del } from "@vercel/blob";

/** PRD §9 — Oracle Cloud DMS is explicitly out of scope for this pass; Vercel Blob is the real storage backend standing in for it. */
export async function uploadDocument(pathPrefix: string, file: File): Promise<{ url: string; sizeBytes: number; mimeType: string }> {
  const blob = await put(`${pathPrefix}/${Date.now()}-${file.name}`, file, { access: "public", addRandomSuffix: true });
  return { url: blob.url, sizeBytes: file.size, mimeType: file.type || "application/octet-stream" };
}

export async function deleteDocument(url: string): Promise<void> {
  await del(url);
}
