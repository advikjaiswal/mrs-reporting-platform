import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg } from "@/lib/authz/scope";

/**
 * Same RBAC checks as the main [id] route, but returns just the filename/size/type —
 * used by FileUploadField to re-display a previously uploaded file's real name after a
 * page reload, when the client only has the stored `/api/attachments/{id}` URL and not
 * the original File object.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let session;
  try {
    session = await requireSessionOrThrow();
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const attachment = await prisma.attachment.findUnique({ where: { id }, include: { organisation: true } });
  if (!attachment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessOrg(session.user, attachment.organisation)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json({ filename: attachment.filename, mimeType: attachment.mimeType, sizeBytes: attachment.sizeBytes });
}
