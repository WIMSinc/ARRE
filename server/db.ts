import { mkdir } from "node:fs/promises";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";

async function connectDatabase() {
  const localDemo = process.env.NODE_ENV === "development" && process.env.ARRE_DEMO === "1";
  const stagingDemo = process.env.ARRE_STAGING_DEMO === "1";
  if (stagingDemo && process.env.DATABASE_URL) {
    throw new Error("ARRE_STAGING_DEMO must use the disposable sample database.");
  }
  if (localDemo || stagingDemo) {
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
      import("@electric-sql/pglite"),
      import("drizzle-orm/pglite"),
      import("drizzle-orm/pglite/migrator"),
    ]);
    if (localDemo) await mkdir(".arre-preview", { recursive: true, mode: 0o700 });
    const demoDb = drizzle(localDemo ? new PGlite(".arre-preview/db") : new PGlite());
    await migrate(demoDb, { migrationsFolder: "migrations" });
    return demoDb;
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. For a local demo, run npm run preview.");
  }

  if (process.env.ARRE_DATABASE_DRIVER === "postgres") {
    const [{ default: postgres }, { drizzle: drizzlePostgres }] = await Promise.all([
      import("postgres"),
      import("drizzle-orm/postgres-js"),
    ]);
    const sql = postgres(process.env.DATABASE_URL, {
      ssl: { rejectUnauthorized: true },
      prepare: false,
      max: 3,
      idle_timeout: 20,
    });
    return drizzlePostgres(sql);
  }

  return drizzle(neon(process.env.DATABASE_URL));
}

export const db = await connectDatabase();
