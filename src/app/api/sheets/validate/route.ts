import { validateAccess, extractSpreadsheetId } from "@/lib/google-sheets/client";
import { requireAdmin } from "@/lib/auth/require-admin";

export async function POST(req: Request) {
  // Only admins can validate/connect new sheets
  const auth = await requireAdmin();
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
  const result = await validateAccess(spreadsheetId);

  return Response.json({
    valid: result.ok,
    accessGranted: result.ok,
    error: result.error ?? null,
    serviceAccountEmail: result.serviceAccountEmail,
    foundTabs: result.foundTabs,
    missingTabs: result.missingTabs,
    spreadsheetId,
  });
}
