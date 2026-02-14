import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/lib/db/queries/player";
import { getCompanyByInviteCode } from "@/lib/db/queries/team";
import { JoinClient } from "./join-client";

interface JoinPageProps {
  params: Promise<{ code: string }>;
}

export default async function JoinPage({ params }: JoinPageProps) {
  const { code } = await params;

  // Validate invite code
  const company = await getCompanyByInviteCode(code);
  if (!company) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 p-4">
        <div className="w-full max-w-sm text-center space-y-4">
          <h1 className="text-xl font-semibold text-neutral-100">Invalid Invite Link</h1>
          <p className="text-sm text-neutral-400">
            This invite link is not valid or has been regenerated. Ask your team admin for a new link.
          </p>
        </div>
      </div>
    );
  }

  // Check if user is authenticated
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Not logged in — show sign-in prompt
    return (
      <JoinClient
        companyName={company.name}
        emailDomain={company.emailDomain ?? ""}
        inviteCode={code}
        authenticated={false}
        userEmail={null}
        error={null}
      />
    );
  }

  // Authenticated — check if already has a player
  const existingPlayer = await getPlayerByUserId(user.id);
  if (existingPlayer) {
    if (existingPlayer.companyId === company.id) {
      // Already on this team
      redirect("/");
    }
    // On a different team
    return (
      <JoinClient
        companyName={company.name}
        emailDomain={company.emailDomain ?? ""}
        inviteCode={code}
        authenticated={true}
        userEmail={user.email ?? ""}
        error="You already belong to another company. You cannot join multiple companies."
      />
    );
  }

  // Validate email domain
  const userDomain = (user.email ?? "").split("@")[1]?.toLowerCase();
  if (!userDomain || userDomain !== company.emailDomain) {
    return (
      <JoinClient
        companyName={company.name}
        emailDomain={company.emailDomain ?? ""}
        inviteCode={code}
        authenticated={true}
        userEmail={user.email ?? ""}
        error={`This invite is restricted to @${company.emailDomain} accounts. Your email (${user.email}) does not match.`}
      />
    );
  }

  // Everything checks out — show the join confirmation
  return (
    <JoinClient
      companyName={company.name}
      emailDomain={company.emailDomain ?? ""}
      inviteCode={code}
      authenticated={true}
      userEmail={user.email ?? ""}
      error={null}
    />
  );
}
