import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/lib/db/queries/player";
import { getConversation, getConversationByCompany, appendMessages } from "@/lib/db/queries/conversation";
import type { ConversationMessage } from "@/lib/db/queries/conversation";

/** GET /api/conversations/[id] — get a conversation with all messages */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const player = await getPlayerByUserId(user.id);
  if (!player) return Response.json({ error: "No player record" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");

  // Team scope: allow read-only access to any conversation in the company
  if (scope === "team") {
    const conversation = await getConversationByCompany(id, player.companyId);
    if (!conversation) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ conversation });
  }

  // Default: player-scoped access
  const conversation = await getConversation(id, player.id);
  if (!conversation) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json({ conversation });
}

/** PATCH /api/conversations/[id] — append messages to a conversation */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const player = await getPlayerByUserId(user.id);
  if (!player) return Response.json({ error: "No player record" }, { status: 403 });

  const body = await req.json();
  const { messages, title } = body as {
    messages: ConversationMessage[];
    title?: string;
  };

  if (!messages || !Array.isArray(messages)) {
    return Response.json({ error: "messages array required" }, { status: 400 });
  }

  const updated = await appendMessages(id, player.id, messages, title);
  if (!updated) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json({ conversation: updated });
}
