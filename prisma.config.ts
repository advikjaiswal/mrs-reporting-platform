import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// CLI-only config (migrate / db push / studio / seed). The running app never
// reads this file — it builds its own PrismaClient with the Neon driver
// adapter in lib/db/client.ts, using the pooled DATABASE_URL.
//
// Migrations need the *direct* (unpooled) connection — pgbouncer's pooled
// connection doesn't support the session-level locks DDL needs.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL_UNPOOLED"),
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
