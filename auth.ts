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

        // Checklist §7 — brute-force lockout: 5 failed attempts locks the account for 15 minutes.
        if (user.lockedUntil && user.lockedUntil > new Date()) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          // /investigate finding — this used to be read-then-write (`user.failedLoginAttempts + 1`
          // computed from the value already in hand, then written back). Two concurrent
          // wrong-password requests both read the same starting count and both write the same
          // "+1" result — a classic lost update (two login attempts registering as only one
          // increment), which under-counts exactly the parallelized-attack scenario brute-force
          // lockout exists to catch. Fixed with an atomic `increment`, which Postgres applies
          // row-locked regardless of how many concurrent requests hit it.
          const updated = await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginAttempts: { increment: 1 } },
          });
          const attempts = updated.failedLoginAttempts;
          if (attempts >= 5) {
            await prisma.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(Date.now() + 15 * 60 * 1000) } });
          }
          // Audit gap fix — LOGIN_FAILED existed in the enum but was never written, so a
          // brute-force pattern left no trail once failedLoginAttempts reset on the next
          // successful login. Attributed to the target account (the only valid actorId
          // available here — AuditLog.actorId is a required FK, so an unknown email below
          // can't be logged this way; a known account's wrong-password attempts are the
          // actual threat this closes visibility on).
          await logAudit({ actorId: user.id, action: "LOGIN_FAILED", entityType: "User", entityId: user.id, after: { attempts, locked: attempts >= 5 } });
          return null;
        }

        if (user.failedLoginAttempts > 0) await prisma.user.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockedUntil: null } });

        // Review item #1 — the temp password shown in the admin credentials table is cleared
        // the moment it's actually used, so it never lingers as a long-term secret.
        if (user.tempPassword) await prisma.user.update({ where: { id: user.id }, data: { tempPassword: null } });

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
