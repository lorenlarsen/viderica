import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/lib/db/queries/player";
import { listConversations, listCompanyConversations, createConversation } from "@/lib/db/queries/conversation";

/** GET /api/conversations — list conversations for the current player (or team) */
export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const player = await getPlayerByUserId(user.id);
  if (!player) return Response.json({ error: "No player record" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");

  if (scope === "team") {
    const conversations = await listCompanyConversations(player.companyId);
    return Response.json({ conversations });
  }

  const conversations = await listConversations(player.id);
  return Response.json({ conversations });
}

/** POST /api/conversations — create a new conversation */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const player = await getPlayerByUserId(user.id);
  if (!player) return Response.json({ error: "No player record" }, { status: 403 });

  const body = await req.json();
  const { title, mentorId, contextType, messages } = body as {
    title?: string;
    mentorId?: string;
    contextType?: string;
    messages?: Array<{ role: "user" | "assistant"; content: string; timestamp: string; mentorId?: string }>;
  };

  const conversation = await createConversation({
    companyId: player.companyId,
    playerId: player.id,
    title,
    mentorId,
    contextType: (contextType as "guide_chamber") ?? "guide_chamber",
    messages,
  });

  return Response.json({ conversation });
}
