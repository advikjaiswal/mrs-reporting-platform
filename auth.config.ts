import type { NextAuthConfig } from "next-auth";
import type { Role, ThematicArea } from "@prisma/client";

// Edge-safe half of the auth config — no providers, no Prisma import, so
// this is what proxy.ts (Edge runtime) can import without dragging the
// Neon/ws driver into a runtime that can't run it. auth.ts extends this
// with the Credentials provider for the Node-runtime route handler and
// Server Component/Action `auth()` calls.
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 }, // 12h — PRD §14.3 session expiry
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isAdminRoute = request.nextUrl.pathname.startsWith("/app/admin");
      const isAppRoute = request.nextUrl.pathname.startsWith("/app");
      if (isAdminRoute) return isLoggedIn && auth.user.role === "SUPER_ADMIN";
      if (isAppRoute) return isLoggedIn;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role as Role;
        token.organisationId = (user as { organisationId: string | null }).organisationId;
        token.thematicAreas = (user as { thematicAreas: ThematicArea[] }).thematicAreas;
        token.isOrgAdmin = (user as { isOrgAdmin: boolean }).isOrgAdmin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as Role;
        session.user.organisationId = token.organisationId as string | null;
        session.user.thematicAreas = (token.thematicAreas as ThematicArea[]) ?? [];
        session.user.isOrgAdmin = Boolean(token.isOrgAdmin);
      }
      return session;
    },
  },
  providers: [], // populated in auth.ts
} satisfies NextAuthConfig;
