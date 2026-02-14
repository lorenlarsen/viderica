import { requirePlayer } from "@/lib/auth/require-admin";
import { getQuestState, saveQuestState } from "@/lib/db/queries/company";

/** GET — load persisted quest state for the current player's company */
export async function GET() {
  const auth = await requirePlayer();
  if (!auth.ok) return auth.response;

  try {
    const questState = await getQuestState(auth.player.companyId);
    return Response.json({ questState });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message ?? "Failed to load quest state" },
      { status: 500 }
    );
  }
}

/** POST — save quest state for the current player's company */
export async function POST(req: Request) {
  const auth = await requirePlayer();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const { questState } = body;

    if (!questState) {
      return Response.json({ error: "Missing questState" }, { status: 400 });
    }

    await saveQuestState(auth.player.companyId, questState);
    return Response.json({ success: true });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message ?? "Failed to save quest state" },
      { status: 500 }
    );
  }
}
