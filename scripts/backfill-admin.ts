/**
 * One-time backfill script:
 * 1. Sets isAdmin = true for all CEOs
 * 2. Generates inviteCode + emailDomain for companies that lack them
 *
 * Usage:  npx tsx scripts/backfill-admin.ts
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, isNull } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";

const { players, companies } = schema;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL not set in .env.local");
    process.exit(1);
  }

  const client = postgres(url);
  const db = drizzle(client, { schema });

  // 1. Set isAdmin = true for all CEOs
  const updated = await db
    .update(players)
    .set({ isAdmin: true })
    .where(eq(players.role, "ceo"))
    .returning({ id: players.id, name: players.name });

  console.log(`✅ Set isAdmin=true for ${updated.length} CEO(s):`);
  for (const p of updated) {
    console.log(`   - ${p.name} (${p.id})`);
  }

  // 2. Generate inviteCode + emailDomain for companies missing them
  const companiesNeedingCode = await db
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(isNull(companies.inviteCode));

  for (const company of companiesNeedingCode) {
    // Find the CEO's email to extract domain
    const ceo = await db
      .select({ email: players.email })
      .from(players)
      .where(eq(players.companyId, company.id))
      .limit(1);

    const email = ceo[0]?.email ?? "";
    const emailDomain = email.split("@")[1]?.toLowerCase() ?? null;
    const inviteCode = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

    await db
      .update(companies)
      .set({ inviteCode, emailDomain })
      .where(eq(companies.id, company.id));

    console.log(`✅ Company "${company.name}":`);
    console.log(`   inviteCode: ${inviteCode}`);
    console.log(`   emailDomain: ${emailDomain}`);
  }

  if (companiesNeedingCode.length === 0) {
    console.log("ℹ️  All companies already have invite codes.");
  }

  await client.end();
  console.log("\n🎉 Backfill complete!");
}

main().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
