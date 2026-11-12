import { prisma } from "@/lib/db/client";

/** Shared by createOrganisationAction (admin) and registerOrganisationAction (public
 *  self-registration) — pulled out of app/app/admin/actions.ts (a "use server" file, which
 *  can only export async functions, so this sync helper couldn't live there and still be
 *  reused by a different "use server" file). */
export function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "org";
}

/** Appends -2, -3, ... until the slug is free. Same logic both organisation-creation paths need. */
export async function uniqueOrgSlug(name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  let suffix = 2;
  while (await prisma.organisation.findUnique({ where: { slug } })) {
    slug = `${base}-${suffix++}`;
  }
  return slug;
}
