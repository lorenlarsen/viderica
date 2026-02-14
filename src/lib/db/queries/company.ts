import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";

/** Update the Google Sheets ID and sync timestamp for a company */
export async function updateCompanySheetId(
  companyId: string,
  googleSheetsId: string | null
) {
  const [updated] = await db
    .update(companies)
    .set({
      googleSheetsId,
      lastSheetsSync: googleSheetsId ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(companies.id, companyId))
    .returning();
  return updated;
}

/** Update only the lastSheetsSync timestamp (after a re-sync) */
export async function updateCompanyLastSync(companyId: string) {
  const [updated] = await db
    .update(companies)
    .set({
      lastSheetsSync: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(companies.id, companyId))
    .returning();
  return updated;
}

/** Get the persisted quest state blob for a company */
export async function getQuestState(companyId: string) {
  const rows = await db
    .select({ questState: companies.questState })
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);
  return rows[0]?.questState ?? null;
}

/** Save the quest state blob for a company */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function saveQuestState(companyId: string, questState: any) {
  const [updated] = await db
    .update(companies)
    .set({
      questState,
      updatedAt: new Date(),
    })
    .where(eq(companies.id, companyId))
    .returning();
  return updated;
}
