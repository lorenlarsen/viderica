import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { guideConversations, players } from "@/lib/db/schema";

export type ConversationMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  mentorId?: string;
};

export type ConversationRow = typeof guideConversations.$inferSelect;

/** List conversations for a player, newest first */
export async function listConversations(playerId: string, limit = 50) {
  return db
    .select({
      id: guideConversations.id,
      title: guideConversations.title,
      mentorId: guideConversations.mentorId,
      contextType: guideConversations.contextType,
      createdAt: guideConversations.createdAt,
      updatedAt: guideConversations.updatedAt,
      // Include message count hint: just the raw messages array
      // (we'll count on the client to keep this query simple)
    })
    .from(guideConversations)
    .where(eq(guideConversations.playerId, playerId))
    .orderBy(desc(guideConversations.updatedAt))
    .limit(limit);
}

/** Get a single conversation with all messages */
export async function getConversation(conversationId: string, playerId: string) {
  const rows = await db
    .select()
    .from(guideConversations)
    .where(
      and(
        eq(guideConversations.id, conversationId),
        eq(guideConversations.playerId, playerId)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

/** Create a new conversation */
export async function createConversation(input: {
  companyId: string;
  playerId: string;
  title?: string;
  mentorId?: string;
  contextType: "guide_chamber" | "war_room" | "mentor_consultation" | "quest_briefing";
  messages?: ConversationMessage[];
}) {
  const [row] = await db
    .insert(guideConversations)
    .values({
      companyId: input.companyId,
      playerId: input.playerId,
      title: input.title ?? null,
      mentorId: input.mentorId ?? null,
      contextType: input.contextType,
      messages: input.messages ?? [],
    })
    .returning();
  return row;
}

/** Append messages to an existing conversation */
export async function appendMessages(
  conversationId: string,
  playerId: string,
  newMessages: ConversationMessage[],
  title?: string
) {
  // Fetch current messages
  const existing = await getConversation(conversationId, playerId);
  if (!existing) return null;

  const updatedMessages = [...(existing.messages as ConversationMessage[]), ...newMessages];

  const updates: Record<string, unknown> = {
    messages: updatedMessages,
    updatedAt: new Date(),
  };

  // Auto-title from first user message if no title set
  if (title) {
    updates.title = title;
  } else if (!existing.title) {
    const firstUserMsg = updatedMessages.find((m) => m.role === "user");
    if (firstUserMsg) {
      updates.title = firstUserMsg.content.slice(0, 100);
    }
  }

  const [row] = await db
    .update(guideConversations)
    .set(updates)
    .where(
      and(
        eq(guideConversations.id, conversationId),
        eq(guideConversations.playerId, playerId)
      )
    )
    .returning();
  return row;
}

// --- Company-scoped queries (for team conversation sharing) ---

/** List ALL conversations for a company, newest first, with player name */
export async function listCompanyConversations(companyId: string, limit = 50) {
  return db
    .select({
      id: guideConversations.id,
      title: guideConversations.title,
      mentorId: guideConversations.mentorId,
      contextType: guideConversations.contextType,
      playerId: guideConversations.playerId,
      playerName: players.name,
      createdAt: guideConversations.createdAt,
      updatedAt: guideConversations.updatedAt,
    })
    .from(guideConversations)
    .innerJoin(players, eq(guideConversations.playerId, players.id))
    .where(eq(guideConversations.companyId, companyId))
    .orderBy(desc(guideConversations.updatedAt))
    .limit(limit);
}

/** Get a single conversation scoped to company (for team read-only view) */
export async function getConversationByCompany(conversationId: string, companyId: string) {
  const rows = await db
    .select()
    .from(guideConversations)
    .where(
      and(
        eq(guideConversations.id, conversationId),
        eq(guideConversations.companyId, companyId)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}
