import { requireAdmin } from "@/lib/auth/require-admin";
import { regenerateInviteCode } from "@/lib/db/queries/team";

/** POST /api/team/invite — admin-only: regenerate the invite code */
export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { player } = auth;

  const updated = await regenerateInviteCode(player.companyId);
  if (!updated) {
    return Response.json({ error: "Failed to regenerate invite code" }, { status: 500 });
  }

  return Response.json({ inviteCode: updated.inviteCode });
}
