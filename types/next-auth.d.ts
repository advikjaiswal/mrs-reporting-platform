import type { Role, ThematicArea } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      organisationId: string | null;
      thematicAreas: ThematicArea[];
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    organisationId: string | null;
    thematicAreas: ThematicArea[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    organisationId?: string | null;
    thematicAreas?: ThematicArea[];
  }
}
