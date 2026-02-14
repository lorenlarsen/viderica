import type {
  CompanyContext,
  FundingRound,
  Product,
  ICP,
  KeyPerson,
} from "@/lib/ai/prompt-layers";

// --- Utilities ---

/** Normalize a header string for flexible matching */
function norm(s: string): string {
  return s.toLowerCase().replace(/[_\-/()%$#]/g, "").replace(/\s+/g, " ").trim();
}

/** Parse a numeric value, stripping $, commas, %, etc. Returns null if unparseable. */
function parseNum(raw: string | undefined): number | null {
  if (!raw || raw.trim() === "") return null;
  const cleaned = raw.replace(/[$,%]/g, "").replace(/,/g, "").trim();
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
}

/** Build a key-value map from a 2-column layout (col A = label, col B = value) */
function buildKVMap(rows: string[][]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const row of rows) {
    if (row[0] && row[1] !== undefined) {
      map[norm(row[0])] = row[1].trim();
    }
  }
  return map;
}

/** Find a value in a KV map using multiple possible key aliases */
function findKV(map: Record<string, string>, aliases: string[]): string | null {
  for (const alias of aliases) {
    const key = norm(alias);
    if (map[key] !== undefined && map[key] !== "") return map[key];
  }
  return null;
}

/**
 * Build a column-index map from a header row.
 * Returns a map of normalized header → column index.
 */
function buildColumnMap(headerRow: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (let i = 0; i < headerRow.length; i++) {
    if (headerRow[i]) {
      map[norm(headerRow[i])] = i;
    }
  }
  return map;
}

/** Get a cell value by matching column aliases */
function getCell(
  row: string[],
  colMap: Record<string, number>,
  aliases: string[]
): string | undefined {
  for (const alias of aliases) {
    const idx = colMap[norm(alias)];
    if (idx !== undefined && row[idx] !== undefined) return row[idx];
  }
  return undefined;
}

// --- Tab Parsers ---

export function parseCompanyInfo(rows: string[][]): Partial<CompanyContext> {
  const kv = buildKVMap(rows);
  return {
    name: findKV(kv, ["company name", "name"]) ?? undefined,
    stage: findKV(kv, ["stage", "company stage", "funding stage"]) ?? undefined,
    industry: findKV(kv, ["industry", "sector"]),
    founded: findKV(kv, ["founded", "year founded", "founded date"]),
    location: findKV(kv, ["location", "city", "headquarters", "hq"]),
    description: findKV(kv, ["description", "elevator pitch", "about"]),
    exitGoalType: findKV(kv, ["exit goal type", "exit type", "exit goal"]) ?? undefined,
    exitGoalValue: findKV(kv, ["exit goal value", "exit target", "exit value"]),
  };
}

export interface MetricsResult {
  current: Partial<CompanyContext>;
  recentChanges: CompanyContext["recentChanges"];
  warnings: string[];
}

export function parseMetrics(rows: string[][]): MetricsResult {
  const warnings: string[] = [];

  if (rows.length < 2) {
    return { current: {}, recentChanges: [], warnings: ["Metrics tab has no data rows"] };
  }

  const colMap = buildColumnMap(rows[0]);

  // Skip notes/description rows: only keep rows where the first cell looks like
  // a date (starts with a digit) — this filters out the sub-header hint row.
  const dataRows = rows.slice(1).filter((r) => {
    const first = r[0]?.trim();
    return first && /^\d/.test(first);
  });

  if (dataRows.length === 0) {
    return { current: {}, recentChanges: [], warnings: ["Metrics tab has no data rows"] };
  }

  const latestRow = dataRows[dataRows.length - 1];
  const prevRow = dataRows.length >= 2 ? dataRows[dataRows.length - 2] : null;

  // Map of CompanyContext field → column aliases
  // Only real business metrics — game-only scores (Market Position, Brand Reputation)
  // are not expected in the sheet and stay as manual UI-only fields.
  const metricDefs: Array<{ field: string; aliases: string[] }> = [
    { field: "arr", aliases: ["arr", "annual recurring revenue"] },
    { field: "mrr", aliases: ["mrr", "monthly recurring revenue"] },
    { field: "cashBalance", aliases: ["cash balance", "cash", "cash on hand", "bank balance"] },
    { field: "burnRate", aliases: ["avg burn 3 months trailing", "3 month average burn", "3mo avg burn", "avg burn", "net burn", "monthly burn", "burn rate", "burn", "average burn"] },
    { field: "runway", aliases: ["runway months", "runway mo", "runway"] },
    { field: "headcount", aliases: ["headcount", "team size", "employees", "head count"] },
    { field: "totalCustomers", aliases: ["customers", "total customers", "customer count", "total active customers"] },
    { field: "npsScore", aliases: ["nps", "nps score", "net promoter score"] },
    { field: "pipelineValue", aliases: ["pipeline value", "qualified pipeline", "pipeline"] },
    { field: "mqls", aliases: ["new mqls", "mqls", "mql", "marketing qualified leads", "leads"] },
    { field: "unqualifiedPipeline", aliases: ["unqualified pipeline", "unqual pipeline", "unqualified"] },
    { field: "gdr", aliases: ["gdr ttm", "gdr", "gross dollar retention", "gross retention"] },
    { field: "ndr", aliases: ["ndr ttm", "ndr", "net dollar retention", "net retention"] },
    { field: "churnRate", aliases: ["annual churn rate", "churn rate", "annual churn", "churn"] },
    { field: "ltvCacRatio", aliases: ["ltvcac ratio", "ltvcac", "ltv cac ratio", "ltv cac"] },
    { field: "arrPerEmployee", aliases: ["arremployee", "arr per employee", "arr employee", "arr per head"] },
    { field: "morale", aliases: ["engagement score", "engagement", "morale", "team morale", "pulse score"] },
  ];

  const current: Record<string, number | null> = {};
  const recentChanges: CompanyContext["recentChanges"] = [];

  for (const def of metricDefs) {
    const val = parseNum(getCell(latestRow, colMap, def.aliases));
    current[def.field] = val;

    if (prevRow && val !== null) {
      const prevVal = parseNum(getCell(prevRow, colMap, def.aliases));
      if (prevVal !== null && prevVal !== val) {
        recentChanges.push({
          metric: def.field,
          previous: prevVal,
          current: val,
          direction: val > prevVal ? "up" : "down",
        });
      }
    }
  }

  // Calculate runway from cash balance and burn rate if not explicitly provided
  if (current["runway"] === undefined || current["runway"] === null) {
    const cash = current["cashBalance"] as number | null;
    const burn = current["burnRate"] as number | null;
    if (cash !== null && burn !== null && burn > 0) {
      current["runway"] = Math.round((cash / burn) * 10) / 10; // 1 decimal place
    }
  }

  return {
    current: current as Partial<CompanyContext>,
    recentChanges,
    warnings,
  };
}

export function parseFunding(rows: string[][]): {
  fundingHistory: FundingRound[];
  totalRaised: number;
  warnings: string[];
} {
  const warnings: string[] = [];

  if (rows.length < 2) {
    return { fundingHistory: [], totalRaised: 0, warnings: [] };
  }

  const colMap = buildColumnMap(rows[0]);
  const dataRows = rows.slice(1).filter((r) => r.some((c) => c?.trim()));

  let totalRaised = 0;
  const fundingHistory: FundingRound[] = [];

  for (const row of dataRows) {
    const amount = parseNum(getCell(row, colMap, ["amount", "amount $", "raised"])) ?? 0;
    totalRaised += amount;

    fundingHistory.push({
      round: getCell(row, colMap, ["round", "stage", "type"]) ?? "",
      amount,
      date: getCell(row, colMap, ["date", "close date"]) ?? "",
      leadInvestor: getCell(row, colMap, ["lead investor", "lead", "lead vc"]) ?? "",
      otherInvestors: getCell(row, colMap, ["other investors", "others", "co-investors"]) ?? "",
      valuation: getCell(row, colMap, ["valuation", "pre-money", "premoney"]) ?? "",
      notes: getCell(row, colMap, ["notes", "note"]) ?? "",
    });
  }

  return { fundingHistory, totalRaised, warnings };
}

export function parseProducts(rows: string[][]): { products: Product[]; warnings: string[] } {
  if (rows.length < 2) return { products: [], warnings: [] };

  const colMap = buildColumnMap(rows[0]);
  const dataRows = rows.slice(1).filter((r) => r.some((c) => c?.trim()));

  const products: Product[] = dataRows.map((row) => ({
    name: getCell(row, colMap, ["name", "product name", "product"]) ?? "",
    description: getCell(row, colMap, ["description", "desc"]) ?? "",
    businessModel: getCell(row, colMap, ["business model", "model", "revenue model"]) ?? "",
    pricing: getCell(row, colMap, ["pricing", "price", "price point"]) ?? "",
    status: getCell(row, colMap, ["status", "stage"]) ?? "",
  }));

  return { products, warnings: [] };
}

export function parseICPs(rows: string[][]): { icps: ICP[]; warnings: string[] } {
  if (rows.length < 2) return { icps: [], warnings: [] };

  const colMap = buildColumnMap(rows[0]);
  const dataRows = rows.slice(1).filter((r) => r.some((c) => c?.trim()));

  const icps: ICP[] = dataRows.map((row) => ({
    name: getCell(row, colMap, ["segment", "segment name", "name", "icp"]) ?? "",
    description: getCell(row, colMap, ["description", "desc"]) ?? "",
    averageDealSize: getCell(row, colMap, ["avg deal size", "average deal size", "deal size", "acv"]) ?? "",
    salesCycle: getCell(row, colMap, ["sales cycle", "cycle length", "cycle"]) ?? "",
    painPoints: getCell(row, colMap, ["pain points", "pains", "problems"]) ?? "",
  }));

  return { icps, warnings: [] };
}

export function parseTeam(rows: string[][]): { keyTeam: KeyPerson[]; warnings: string[] } {
  if (rows.length < 2) return { keyTeam: [], warnings: [] };

  const colMap = buildColumnMap(rows[0]);
  const dataRows = rows.slice(1).filter((r) => r.some((c) => c?.trim()));

  const keyTeam: KeyPerson[] = dataRows.map((row) => ({
    name: getCell(row, colMap, ["name", "person", "team member"]) ?? "",
    title: getCell(row, colMap, ["title", "role", "position"]) ?? "",
    startDate: getCell(row, colMap, ["start date", "joined", "start"]) ?? "",
    background: getCell(row, colMap, ["background", "bio", "experience"]) ?? "",
  }));

  return { keyTeam, warnings: [] };
}

export function parseMarket(rows: string[][]): {
  competitors: string | null;
  differentiators: string | null;
  currentChallenges: string | null;
  warnings: string[];
} {
  const kv = buildKVMap(rows);
  return {
    competitors: findKV(kv, ["competitors", "competition", "competitive landscape"]),
    differentiators: findKV(kv, ["differentiators", "differentiation", "moat", "competitive advantage"]),
    currentChallenges: findKV(kv, ["current challenges", "challenges", "key challenges", "risks"]),
    warnings: [],
  };
}

// --- Combine all tabs ---

export interface ParseResult {
  data: Partial<CompanyContext>;
  warnings: string[];
}

export function parseEntireSheet(
  tabs: Record<string, string[][]>
): ParseResult {
  const warnings: string[] = [];
  let data: Partial<CompanyContext> = {};

  // Company Info
  if (tabs["Company Info"]) {
    data = { ...data, ...parseCompanyInfo(tabs["Company Info"]) };
  } else {
    warnings.push("Missing tab: Company Info");
  }

  // Metrics
  if (tabs["Metrics"]) {
    const m = parseMetrics(tabs["Metrics"]);
    data = { ...data, ...m.current, recentChanges: m.recentChanges };
    warnings.push(...m.warnings);
  } else {
    warnings.push("Missing tab: Metrics");
  }

  // Funding
  if (tabs["Funding"]) {
    const f = parseFunding(tabs["Funding"]);
    data.fundingHistory = f.fundingHistory;
    data.totalRaised = f.totalRaised;
    warnings.push(...f.warnings);
  }

  // Products
  if (tabs["Products"]) {
    const p = parseProducts(tabs["Products"]);
    data.products = p.products;
    warnings.push(...p.warnings);
  }

  // ICPs
  if (tabs["ICPs"]) {
    const i = parseICPs(tabs["ICPs"]);
    data.icps = i.icps;
    warnings.push(...i.warnings);
  }

  // Team
  if (tabs["Team"]) {
    const t = parseTeam(tabs["Team"]);
    data.keyTeam = t.keyTeam;
    warnings.push(...t.warnings);
  }

  // Market
  if (tabs["Market"]) {
    const m = parseMarket(tabs["Market"]);
    data.competitors = m.competitors;
    data.differentiators = m.differentiators;
    data.currentChallenges = m.currentChallenges;
    warnings.push(...m.warnings);
  }

  return { data, warnings };
}
