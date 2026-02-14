import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Lazy-init so the app doesn't crash in demo mode (no DATABASE_URL)
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (_db) return _db;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Database operations require a configured database.");
  }
  const client = postgres(connectionString);
  _db = drizzle(client, { schema });
  return _db;
}

// Keep the direct export for backwards compat in server-only code.
// This will throw at access time if DATABASE_URL is not set, which is fine
// because server API routes always have it.
export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_, prop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (getDb() as any)[prop];
  },
});
