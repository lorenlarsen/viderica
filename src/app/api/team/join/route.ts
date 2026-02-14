import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/lib/db/queries/player";
import { getCompanyByInviteCode, createPlayerFromInvite } from "@/lib/db/queries/team";

/** POST /api/team/join — join a company via invite code */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { inviteCode } = body;

  if (!inviteCode || typeof inviteCode !== "string") {
    return Response.json({ error: "Missing invite code" }, { status: 400 });
  }

  // Look up company by invite code
  const company = await getCompanyByInviteCode(inviteCode);
  if (!company) {
    return Response.json({ error: "Invalid invite link" }, { status: 404 });
  }

  // Check if user already has a player record
  const existingPlayer = await getPlayerByUserId(user.id);
  if (existingPlayer) {
    if (existingPlayer.companyId === company.id) {
      // Already on this team
      return Response.json({ success: true, companyId: company.id, alreadyMember: true });
    }
    return Response.json(
      { error: "You already belong to another company" },
      { status: 409 }
    );
  }

  // Validate email domain
  const userEmail = user.email ?? "";
  const userDomain = userEmail.split("@")[1]?.toLowerCase();

  if (!userDomain || !company.emailDomain || userDomain !== company.emailDomain) {
    return Response.json(
      {
        error: `This invite is restricted to @${company.emailDomain} accounts. Your email domain (@${userDomain ?? "unknown"}) does not match.`,
      },
      { status: 403 }
    );
  }

  // Create the player
  const player = await createPlayerFromInvite({
    userId: user.id,
    name: user.user_metadata?.full_name ?? userEmail.split("@")[0],
    email: userEmail,
    companyId: company.id,
  });

  return Response.json({ success: true, companyId: company.id, playerId: player.id });
}
