import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg } from "@/lib/authz/scope";
import { readDocument } from "@/lib/blob";

/**
 * Checklist §7 "organisation-level access restrictions" extended to documents, not just
 * pages — this is the only way the app's own UI ever links to an uploaded file (see
 * lib/blob.ts for why the underlying store itself isn't private). It re-checks RBAC on
 * every request rather than trusting that whoever has the link is allowed to see it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const forceDownload = new URL(request.url).searchParams.get("download") === "1";

  let session;
  try {
    session = await requireSessionOrThrow();
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const attachment = await prisma.attachment.findUnique({ where: { id }, include: { organisation: true } });
  if (!attachment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessOrg(session.user, attachment.organisation)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const result = await readDocument(attachment.blobUrl);
  if (!result?.stream) return NextResponse.json({ error: "File not found in storage" }, { status: 404 });

  return new NextResponse(result.stream as unknown as ReadableStream, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${attachment.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
