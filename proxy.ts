import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Edge runtime: only the DB-free half of the config, so this never pulls in
// Prisma/the Neon driver. Enforces PRD §14.3 — authorization at the
// routing layer, not just hidden UI — for every request under /app, before
// a single Server Component or Server Action runs.
const { auth } = NextAuth(authConfig);

export const proxy = auth;

export const proxyConfig = {
  matcher: ["/app/:path*"],
};
