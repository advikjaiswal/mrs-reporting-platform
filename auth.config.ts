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
    /**
     * /investigate finding, live incident (2026-12-09/10) — "data disappears after upload,
     * happening in all sections" + "Couldn't save draft: An unexpected response was received
     * from the server." Root cause: a Server Action invocation is a POST to the SAME /app/...
     * route the page is already on (Next tags it with a `next-action` request header), so this
     * middleware's matcher (["/app/:path*"]) was intercepting it exactly like a page navigation.
     * When a grantee's 12h session (PRD §14.3) expired mid-session — easy to hit over a long
     * form-filling day with no full page reload to trigger NextAuth's sliding-cookie refresh —
     * `isLoggedIn` went false and this callback returned false, which NextAuth's middleware
     * turns into an HTTP redirect to /login. For a page GET that's correct; for a Server Action
     * POST, the browser's action-dispatch runtime receives the /login PAGE'S HTML where it
     * expects a Flight-encoded action response, can't decode it, and surfaces exactly the
     * generic "unexpected response" crash reported — before saveDraftAction/uploadAttachmentAction
     * ever ran, so their own try/catch (which already turns an expired session into a clean
     * `{error: "Not authenticated"}` toast — see lib/authz/session.ts's requireSessionOrThrow)
     * never got a chance to handle it gracefully.
     *
     * Fix: exempt Server Action requests from this gate entirely and let them fall through to
     * the actual action, which already does its own `requireSessionOrThrow()` check server-side
     * — same defense-in-depth principle already documented for the admin actions (PRD §14.3
     * "not merely the UI": the action itself enforces access, this middleware is the page/UI
     * layer on top of that, not instead of it). This restores the graceful, already-correct
     * in-action error handling for every save/upload instead of a client-crashing redirect, and
     * pairs with real-annual-report-form.tsx's isAuthFailureMessage() handling of whatever that
     * action now cleanly returns.
     */
    authorized({ auth, request }) {
      if (request.headers.get("next-action")) return true;
      const isLoggedIn = !!auth?.user;
      const path = request.nextUrl.pathname;
      // Review item #7 — user/account administration is Admin (VIC_ADMIN) and Super Admin
      // only; Form Builder and the Audit Log stay Super-Admin-only.
      if (path.startsWith("/app/admin/users")) return isLoggedIn && (auth.user.role === "SUPER_ADMIN" || auth.user.role === "VIC_ADMIN");
      if (path.startsWith("/app/admin")) return isLoggedIn && auth.user.role === "SUPER_ADMIN";
      if (path.startsWith("/app")) return isLoggedIn;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role as Role;
        token.organisationId = (user as { organisationId: string | null }).organisationId;
        token.thematicAreas = (user as { thematicAreas: ThematicArea[] }).thematicAreas;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as Role;
        session.user.organisationId = token.organisationId as string | null;
        session.user.thematicAreas = (token.thematicAreas as ThematicArea[]) ?? [];
      }
      return session;
    },
  },
  providers: [], // populated in auth.ts
} satisfies NextAuthConfig;
