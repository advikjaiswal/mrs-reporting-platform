import type { Role, ThematicArea } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      organisationId: string | null;
      thematicAreas: ThematicArea[];
      isOrgAdmin: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    organisationId: string | null;
    thematicAreas: ThematicArea[];
    isOrgAdmin: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    organisationId?: string | null;
    thematicAreas?: ThematicArea[];
    isOrgAdmin?: boolean;
  }
}
