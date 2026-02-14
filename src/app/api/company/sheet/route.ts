import { requireAdmin, requirePlayer } from "@/lib/auth/require-admin";
import { updateCompanySheetId, updateCompanyLastSync } from "@/lib/db/queries/company";

export async function POST(req: Request) {
  const body = await req.json();
  const { googleSheetsId, syncOnly } = body as {
    googleSheetsId?: string;
    syncOnly?: boolean;
  };

  // syncOnly requests can come from any player (auto-sync on page load)
  // Other operations (setting sheet ID) require admin
  let player;
  if (syncOnly) {
    const auth = await requirePlayer();
    if (!auth.ok) return auth.response;
    player = auth.player;
  } else {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    player = auth.player;
  }

  try {
    if (syncOnly) {
      // Just update the last sync timestamp
      const updated = await updateCompanyLastSync(player.companyId);
      return Response.json({
        success: true,
        lastSheetsSync: updated.lastSheetsSync,
      });
    }

    // Save/update the sheet ID
    if (!googleSheetsId || googleSheetsId.trim().length === 0) {
      return Response.json({ error: "Missing googleSheetsId" }, { status: 400 });
    }

    const updated = await updateCompanySheetId(player.companyId, googleSheetsId);
    return Response.json({
      success: true,
      googleSheetsId: updated.googleSheetsId,
      lastSheetsSync: updated.lastSheetsSync,
    });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message ?? "Failed to update company" },
      { status: 500 }
    );
  }
}
