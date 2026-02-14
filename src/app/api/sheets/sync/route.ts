import { readAllTabs, extractSpreadsheetId } from "@/lib/google-sheets/client";
import { parseEntireSheet } from "@/lib/google-sheets/parser";
import { requirePlayer } from "@/lib/auth/require-admin";

export const maxDuration = 30;

export async function POST(req: Request) {
  // Any team member can trigger a sync (auto-sync on page load)
  const auth = await requirePlayer();
  if (!auth.ok) return auth.response;

  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
    return Response.json(
      { error: "Google Sheets not configured on the server" },
      { status: 500 }
    );
  }

  const { spreadsheetId: rawId }: { spreadsheetId: string } = await req.json();

  if (!rawId || rawId.trim().length === 0) {
    return Response.json({ error: "Missing spreadsheet ID or URL" }, { status: 400 });
  }

  const spreadsheetId = extractSpreadsheetId(rawId);

  try {
    const tabs = await readAllTabs(spreadsheetId);
    const { data, warnings } = parseEntireSheet(tabs);

    return Response.json({
      success: true,
      data,
      warnings,
      lastSynced: new Date().toISOString(),
    });
  } catch (err) {
    const message = (err as Error).message ?? "Unknown error";

    if (message.includes("403") || message.includes("not have access")) {
      return Response.json(
        { error: "Sheet not accessible. Make sure you shared it with the service account." },
        { status: 403 }
      );
    }

    if (message.includes("404")) {
      return Response.json(
        { error: "Spreadsheet not found. Check the URL." },
        { status: 404 }
      );
    }

    return Response.json({ error: message }, { status: 500 });
  }
}
