import { google, type sheets_v4 } from "googleapis";
import { EXPECTED_TABS } from "./constants";

export { EXPECTED_TABS };
export type { TabName } from "./constants";

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !key) {
    throw new Error("Google Sheets credentials not configured");
  }

  return new google.auth.GoogleAuth({
    credentials: {
      client_email: email,
      // .env escapes newlines as literal \n — restore them
      private_key: key.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
}

function getSheetsClient(): sheets_v4.Sheets {
  return google.sheets({ version: "v4", auth: getAuth() });
}

/** Read a single range from a spreadsheet */
export async function readSheet(
  spreadsheetId: string,
  range: string
): Promise<string[][]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
  return (res.data.values as string[][]) ?? [];
}

/** Read all expected tabs in a single batch request */
export async function readAllTabs(
  spreadsheetId: string
): Promise<Record<string, string[][]>> {
  const sheets = getSheetsClient();

  // First, get the spreadsheet metadata to see which tabs exist
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties.title",
  });

  const existingTabs = new Set(
    meta.data.sheets?.map((s) => s.properties?.title ?? "") ?? []
  );

  // Build ranges for tabs that exist
  const ranges = EXPECTED_TABS.filter((tab) => existingTabs.has(tab)).map(
    (tab) => `'${tab}'`
  );

  if (ranges.length === 0) {
    return {};
  }

  const res = await sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges,
  });

  const result: Record<string, string[][]> = {};
  for (const vr of res.data.valueRanges ?? []) {
    // Range looks like "'Company Info'!A1:Z1000" — extract tab name
    const tabName = vr.range?.match(/^'?([^'!]+)'?!/)?.[1] ?? "";
    result[tabName] = (vr.values as string[][]) ?? [];
  }

  return result;
}

/** Validate access to a spreadsheet. Returns info about what tabs exist. */
export async function validateAccess(spreadsheetId: string): Promise<{
  ok: boolean;
  error?: string;
  serviceAccountEmail: string;
  foundTabs: string[];
  missingTabs: string[];
}> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";

  try {
    const sheets = getSheetsClient();
    const meta = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: "sheets.properties.title",
    });

    const existingTabs = new Set(
      meta.data.sheets?.map((s) => s.properties?.title ?? "") ?? []
    );

    const foundTabs = EXPECTED_TABS.filter((t) => existingTabs.has(t));
    const missingTabs = EXPECTED_TABS.filter((t) => !existingTabs.has(t));

    return {
      ok: true,
      serviceAccountEmail: email,
      foundTabs: [...foundTabs],
      missingTabs: [...missingTabs],
    };
  } catch (err) {
    const message = (err as Error).message ?? "Unknown error";

    if (message.includes("403") || message.includes("not have access")) {
      return {
        ok: false,
        error: `Sheet not shared with service account. Share it with: ${email}`,
        serviceAccountEmail: email,
        foundTabs: [],
        missingTabs: [...EXPECTED_TABS],
      };
    }

    if (message.includes("404") || message.includes("not found")) {
      return {
        ok: false,
        error: "Spreadsheet not found. Check the URL or ID.",
        serviceAccountEmail: email,
        foundTabs: [],
        missingTabs: [...EXPECTED_TABS],
      };
    }

    if (
      message.includes("not supported") ||
      message.includes("This operation is not supported")
    ) {
      return {
        ok: false,
        error:
          "This file is not a native Google Sheet (it may be an .xlsx uploaded to Drive). Open the file in Google Sheets, then go to File → Save as Google Sheets, and use the new URL.",
        serviceAccountEmail: email,
        foundTabs: [],
        missingTabs: [...EXPECTED_TABS],
      };
    }

    return {
      ok: false,
      error: message,
      serviceAccountEmail: email,
      foundTabs: [],
      missingTabs: [...EXPECTED_TABS],
    };
  }
}

/** Extract spreadsheet ID from a Google Sheets URL or return the raw ID */
export function extractSpreadsheetId(input: string): string {
  // Full URL: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit...
  const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  // Assume raw ID
  return input.trim();
}
