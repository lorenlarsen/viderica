import { createClient } from "@/lib/supabase/server";
import {
  getPlayerWithCompany,
  findPendingInviteByEmail,
  claimInvite,
  getPlayerStats,
  type PlayerWithCompany,
} from "@/lib/db/queries/player";

export interface CurrentPlayerResult {
  userId: string;
  email: string;
  player: PlayerWithCompany["player"] | null;
  company: PlayerWithCompany["company"] | null;
  stats: Awaited<ReturnType<typeof getPlayerStats>> | null;
}

/**
 * Server-side helper: resolves the current Supabase auth user into
 * their player + company records from the DB.
 *
 * Returns null if no authenticated user.
 * Returns { userId, email, player: null, company: null } if user exists but
 * has no player record (needs onboarding).
 *
 * Also handles claiming pending invites: if a player row exists
 * with matching email but no userId (invited but not yet joined),
 * we link it automatically.
 */
export async function getCurrentPlayer(): Promise<CurrentPlayerResult | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const userId = user.id;
  const email = user.email ?? "";

  // Try to find an existing player record by auth user ID
  let result = await getPlayerWithCompany(userId);

  // If no record by userId, check for a pending invite by email
  if (!result && email) {
    const pendingInvite = await findPendingInviteByEmail(email);
    if (pendingInvite) {
      await claimInvite(pendingInvite.id, userId);
      result = await getPlayerWithCompany(userId);
    }
  }

  if (!result) {
    return { userId, email, player: null, company: null, stats: null };
  }

  const stats = await getPlayerStats(result.player.id);

  return {
    userId,
    email,
    player: result.player,
    company: result.company,
    stats,
  };
}

/** Quick check: are Supabase env vars configured? */
export function hasSupabaseConfig(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/** Quick check: is the database configured? */
export function hasDatabaseConfig(): boolean {
  return !!process.env.DATABASE_URL;
}
