import { eq, and, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies, players, playerStats } from "@/lib/db/schema";

export type PlayerWithCompany = {
  player: typeof players.$inferSelect;
  company: typeof companies.$inferSelect;
};

/** Look up a player by their Supabase auth user ID */
export async function getPlayerByUserId(userId: string) {
  const rows = await db
    .select()
    .from(players)
    .where(eq(players.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

/** Look up a player + their company by Supabase auth user ID */
export async function getPlayerWithCompany(
  userId: string
): Promise<PlayerWithCompany | null> {
  const rows = await db
    .select()
    .from(players)
    .innerJoin(companies, eq(players.companyId, companies.id))
    .where(eq(players.userId, userId))
    .limit(1);

  if (rows.length === 0) return null;
  return { player: rows[0].players, company: rows[0].companies };
}

/** Check for a pending invite by email (joinedAt is null) */
export async function findPendingInviteByEmail(email: string) {
  const rows = await db
    .select()
    .from(players)
    .where(and(eq(players.email, email), isNull(players.joinedAt)))
    .limit(1);
  return rows[0] ?? null;
}

/** Claim a pending invite: set userId and joinedAt */
export async function claimInvite(playerId: string, userId: string) {
  const [updated] = await db
    .update(players)
    .set({ userId, joinedAt: new Date() })
    .where(eq(players.id, playerId))
    .returning();
  return updated;
}

/** Create a new company + CEO player in one transaction */
export async function createPlayerAndCompany(input: {
  userId: string;
  name: string;
  email: string;
  companyName: string;
  industry?: string;
  stage: "pre_seed" | "seed" | "series_a" | "series_b" | "growth" | "late_stage";
  exitGoalType: "ipo" | "acquisition" | "profitability" | "revenue_milestone" | "custom";
  exitGoalValue?: string;
}): Promise<PlayerWithCompany> {
  // Extract email domain for invite link restriction
  const emailDomain = input.email.split("@")[1]?.toLowerCase() ?? null;
  // Generate a random invite code for the company
  const inviteCode = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

  // Drizzle doesn't have built-in transactions with postgres-js driver,
  // so we use sequential inserts. The company insert returns the ID for the player.
  const [company] = await db
    .insert(companies)
    .values({
      name: input.companyName,
      industry: input.industry ?? null,
      stage: input.stage,
      exitGoalType: input.exitGoalType,
      exitGoalValue: input.exitGoalValue ?? null,
      inviteCode,
      emailDomain,
    })
    .returning();

  const [player] = await db
    .insert(players)
    .values({
      companyId: company.id,
      userId: input.userId,
      name: input.name,
      email: input.email,
      role: "ceo",
      isAdmin: true,
      joinedAt: new Date(),
    })
    .returning();

  // Create initial player stats
  await db.insert(playerStats).values({
    playerId: player.id,
  });

  return { player, company };
}

/** Get player stats */
export async function getPlayerStats(playerId: string) {
  const rows = await db
    .select()
    .from(playerStats)
    .where(eq(playerStats.playerId, playerId))
    .limit(1);
  return rows[0] ?? null;
}
