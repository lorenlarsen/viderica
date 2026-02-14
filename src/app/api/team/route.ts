import { requirePlayer, requireAdmin } from "@/lib/auth/require-admin";
import { listTeamMembers, setPlayerAdmin, removePlayer } from "@/lib/db/queries/team";
import { db } from "@/lib/db";
import { companies } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/** GET /api/team — list team members + invite info (any authenticated member) */
export async function GET() {
  const auth = await requirePlayer();
  if (!auth.ok) return auth.response;

  const { player } = auth;

  const members = await listTeamMembers(player.companyId);

  // Fetch invite info from company
  const companyRows = await db
    .select({
      inviteCode: companies.inviteCode,
      emailDomain: companies.emailDomain,
    })
    .from(companies)
    .where(eq(companies.id, player.companyId))
    .limit(1);

  const company = companyRows[0];

  return Response.json({
    members,
    inviteCode: company?.inviteCode ?? null,
    emailDomain: company?.emailDomain ?? null,
  });
}

/** PATCH /api/team — admin-only: manage team members */
export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { player } = auth;

  const body = await req.json();
  const { playerId, action } = body as {
    playerId: string;
    action: "set_admin" | "remove_admin" | "remove";
  };

  if (!playerId || !action) {
    return Response.json({ error: "Missing playerId or action" }, { status: 400 });
  }

  // Prevent self-removal
  if (playerId === player.id && (action === "remove" || action === "remove_admin")) {
    return Response.json({ error: "Cannot remove or demote yourself" }, { status: 400 });
  }

  try {
    switch (action) {
      case "set_admin": {
        const updated = await setPlayerAdmin(playerId, player.companyId, true);
        if (!updated) return Response.json({ error: "Player not found" }, { status: 404 });
        return Response.json({ success: true, player: updated });
      }
      case "remove_admin": {
        const updated = await setPlayerAdmin(playerId, player.companyId, false);
        if (!updated) return Response.json({ error: "Player not found" }, { status: 404 });
        return Response.json({ success: true, player: updated });
      }
      case "remove": {
        const removed = await removePlayer(playerId, player.companyId);
        if (!removed) return Response.json({ error: "Player not found" }, { status: 404 });
        return Response.json({ success: true });
      }
      default:
        return Response.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (err) {
    return Response.json(
      { error: (err as Error).message ?? "Failed to update team" },
      { status: 400 }
    );
  }
}
