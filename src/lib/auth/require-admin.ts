import { createClient } from "@/lib/supabase/server";
import { getPlayerByUserId } from "@/lib/db/queries/player";

type Player = NonNullable<Awaited<ReturnType<typeof getPlayerByUserId>>>;

type AdminResult =
  | { ok: true; player: Player; userId: string }
  | { ok: false; response: Response };

/**
 * Reusable auth + admin check for API routes.
 * Returns the player if they're an admin, or a 401/403 Response if not.
 */
export async function requireAdmin(): Promise<AdminResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return {
      ok: false,
      response: Response.json({ error: "No player record found" }, { status: 403 }),
    };
  }

  if (!player.isAdmin) {
    return {
      ok: false,
      response: Response.json({ error: "Admin access required" }, { status: 403 }),
    };
  }

  return { ok: true, player, userId: user.id };
}

type PlayerResult =
  | { ok: true; player: Player; userId: string }
  | { ok: false; response: Response };

/**
 * Reusable auth check (any authenticated player, not admin-specific).
 */
export async function requirePlayer(): Promise<PlayerResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return {
      ok: false,
      response: Response.json({ error: "No player record found" }, { status: 403 }),
    };
  }

  return { ok: true, player, userId: user.id };
}
