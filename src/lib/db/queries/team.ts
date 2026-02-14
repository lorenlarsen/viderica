import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies, players, playerStats } from "@/lib/db/schema";

/** Look up a company by its invite code */
export async function getCompanyByInviteCode(inviteCode: string) {
  const rows = await db
    .select()
    .from(companies)
    .where(eq(companies.inviteCode, inviteCode))
    .limit(1);
  return rows[0] ?? null;
}

/** List all players for a company (for the team roster) */
export async function listTeamMembers(companyId: string) {
  return db
    .select({
      id: players.id,
      name: players.name,
      email: players.email,
      role: players.role,
      domain: players.domain,
      isAdmin: players.isAdmin,
      isActive: players.isActive,
      joinedAt: players.joinedAt,
      invitedAt: players.invitedAt,
    })
    .from(players)
    .where(eq(players.companyId, companyId))
    .orderBy(players.joinedAt);
}

/** Create a new player when someone joins via invite link */
export async function createPlayerFromInvite(input: {
  userId: string;
  name: string;
  email: string;
  companyId: string;
}) {
  const [player] = await db
    .insert(players)
    .values({
      companyId: input.companyId,
      userId: input.userId,
      name: input.name,
      email: input.email,
      role: "executive",
      isAdmin: false,
      joinedAt: new Date(),
    })
    .returning();

  // Create initial player stats
  await db.insert(playerStats).values({
    playerId: player.id,
  });

  return player;
}

/** Toggle a player's admin status */
export async function setPlayerAdmin(
  playerId: string,
  companyId: string,
  isAdmin: boolean
) {
  const [updated] = await db
    .update(players)
    .set({ isAdmin })
    .where(and(eq(players.id, playerId), eq(players.companyId, companyId)))
    .returning();
  return updated ?? null;
}

/** Remove a player from the team (deactivate, don't hard-delete) */
export async function removePlayer(playerId: string, companyId: string) {
  // Prevent removing the last admin
  const admins = await db
    .select({ id: players.id })
    .from(players)
    .where(
      and(
        eq(players.companyId, companyId),
        eq(players.isAdmin, true),
        eq(players.isActive, true)
      )
    );

  const isLastAdmin =
    admins.length === 1 && admins[0].id === playerId;
  if (isLastAdmin) {
    throw new Error("Cannot remove the last admin");
  }

  const [updated] = await db
    .update(players)
    .set({ isActive: false })
    .where(and(eq(players.id, playerId), eq(players.companyId, companyId)))
    .returning();
  return updated ?? null;
}

/** Regenerate the invite code for a company */
export async function regenerateInviteCode(companyId: string) {
  const newCode = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const [updated] = await db
    .update(companies)
    .set({ inviteCode: newCode, updatedAt: new Date() })
    .where(eq(companies.id, companyId))
    .returning();
  return updated ?? null;
}
