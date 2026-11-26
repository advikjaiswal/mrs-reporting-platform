import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentUpgrade: "security",
    // /investigate finding — real root cause of the "Minified React error #441" uploads
    // bug (distinct from the Server-Action-throw class of #441 already fixed in
    // app/app/admin/actions.ts and app/app/report/[orgSlug]/actions.ts): Next.js's OWN
    // default body size limit for any Server Action is 1 MB (hardcoded in
    // next/dist/server/app-render/action-handler.js, unrelated to this app's own
    // MAX_UPLOAD_BYTES = 25 MB in lib/blob.ts). Evidence/document upload
    // (uploadAttachmentAction) is invoked as a real Server Action with the File inline in
    // its body, so ANY upload over ~1 MB was rejected by Next's framework layer with a 413
    // BEFORE uploadAttachmentAction's own try/catch (or lib/blob.ts's 25 MB check) ever ran
    // — explaining why a 6.6 MB file failed AND why reducing it to 2 MB still failed. In
    // production that 413 gets wrapped into the generic redacted "error occurred during
    // Server Components render" message, which is exactly React's minified error #441.
    // Raised to 4mb — the most this config can safely guarantee, since Vercel's own Function
    // platform layer hard-caps every request body at 4.5 MB regardless of this setting; files
    // above ~4mb still need a genuine fix (direct browser-to-Blob client upload, bypassing
    // the Function body entirely) to really reach the documented 25 MB ceiling. Flagged, not
    // silently left — see CLAUDE.md.
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Checklist §7 "OWASP Top 10 review" — baseline hardening headers. No CSP here: the
  // Annual Report form embeds Recharts/inline styles broadly enough that a strict CSP
  // needs its own dedicated pass rather than being bolted on as a drive-by change.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
