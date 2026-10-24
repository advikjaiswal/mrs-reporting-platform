import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { logAudit } from "@/lib/audit";
import { authConfig } from "@/auth.config";

// Full config — Node runtime only (API route handler, Server Components,
// Server Actions). Credentials-only: no third-party OAuth app to register,
// so the stack stays provisionable without extra account sign-ups beyond
// what this session already created (Neon + Blob). Sessions are JWT-encoded
// rather than DB-backed, so no Account/Session tables are needed either.
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        await logAudit({ actorId: user.id, action: "LOGIN", entityType: "User", entityId: user.id });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          organisationId: user.organisationId,
          thematicAreas: user.thematicAreas,
        };
      },
    }),
  ],
});
