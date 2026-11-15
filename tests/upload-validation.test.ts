import { test } from "node:test";
import assert from "node:assert/strict";
import { validateUpload, UploadValidationError, MAX_UPLOAD_BYTES } from "../lib/blob";

const PDF_MAGIC = Buffer.from("%PDF-1.4\n%fake-but-real-signature\n");
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const ELF_MAGIC = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const PLAIN_TEXT = Buffer.from("just some plain text, no magic bytes at all");

test("real PDF content, declared as PDF — accepted", async () => {
  const mimeType = await validateUpload(PDF_MAGIC.length, "application/pdf", PDF_MAGIC);
  assert.equal(mimeType, "application/pdf");
});

test("oversized file is rejected regardless of content", async () => {
  await assert.rejects(
    () => validateUpload(MAX_UPLOAD_BYTES + 1, "application/pdf", PDF_MAGIC),
    UploadValidationError
  );
});

test("declared type outside the allow-list is rejected before any sniffing happens", async () => {
  await assert.rejects(
    () => validateUpload(PDF_MAGIC.length, "application/x-executable", PDF_MAGIC),
    UploadValidationError
  );
});

test("real finding, now fixed: an ELF executable disguised with an allowed declared type is caught by content sniffing", async () => {
  await assert.rejects(
    () => validateUpload(ELF_MAGIC.length, "application/pdf", ELF_MAGIC),
    (e: unknown) => e instanceof UploadValidationError && /actual content/.test((e as Error).message)
  );
});

test("real PNG content declared as PDF is still accepted — sniffing blocks dangerous/unexpected content, not every mismatched-but-still-safe label", async () => {
  // PNG is itself one of this app's allowed types, so this isn't the attack the fix targets
  // (a disguised executable/script/archive) — just a mislabeled-but-harmless upload. Documented
  // here so a future change to tighten this doesn't silently assume it was never considered.
  const mimeType = await validateUpload(PNG_MAGIC.length, "application/pdf", PNG_MAGIC);
  assert.equal(mimeType, "application/pdf");
});

test("known, accepted limitation: content with no magic signature (e.g. plain text) falls through to the declared-type check, same as before this fix", async () => {
  // file-type can't put a signature on plain text — nothing to sniff. This is still safe:
  // the allow-list excludes text/html and image/svg+xml, and the app's global
  // X-Content-Type-Options: nosniff header stops a browser from executing a declared
  // Content-Type as something else regardless of what the underlying bytes actually are.
  const mimeType = await validateUpload(PLAIN_TEXT.length, "application/pdf", PLAIN_TEXT);
  assert.equal(mimeType, "application/pdf");
});
