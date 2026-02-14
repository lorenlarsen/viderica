// Layered prompt system for The Founder's Journey guide (SPEC Section 5)
// Each layer adds context. Layers compose into the final system prompt.

export interface FundingRound {
  round: string; // e.g. "Pre-seed", "Seed", "Series A"
  amount: number;
  date: string; // e.g. "2024-06"
  leadInvestor: string;
  otherInvestors: string;
  valuation: string; // e.g. "$10M pre-money"
  notes: string;
}

export interface Product {
  name: string;
  description: string;
  businessModel: string; // e.g. "SaaS subscription", "Usage-based", "Marketplace"
  pricing: string; // e.g. "$99/mo starter, $499/mo pro"
  status: string; // e.g. "GA", "Beta", "In development"
}

export interface ICP {
  name: string; // e.g. "Mid-market SaaS companies"
  description: string;
  averageDealSize: string;
  salesCycle: string; // e.g. "30-60 days"
  painPoints: string;
}

export interface KeyPerson {
  name: string;
  title: string;
  startDate: string;
  background: string; // brief relevant experience
}

export interface CompanyContext {
  name: string;
  stage: string;
  industry: string | null;
  exitGoalType: string;
  exitGoalValue: string | null;

  // Rich context
  description: string | null; // elevator pitch
  founded: string | null; // e.g. "2023"
  location: string | null;
  fundingHistory: FundingRound[];
  totalRaised: number | null;
  products: Product[];
  icps: ICP[];
  keyTeam: KeyPerson[];
  competitors: string | null; // freeform
  differentiators: string | null; // freeform
  currentChallenges: string | null; // freeform

  // Metrics — Financial
  arr: number | null;
  mrr: number | null;
  cashBalance: number | null; // cash on hand
  burnRate: number | null; // 3-month average burn
  runway: number | null; // calculated: cashBalance / burnRate
  headcount: number | null;
  totalCustomers: number | null;
  npsScore: number | null;
  pipelineValue: number | null; // qualified pipeline

  // Metrics — Pipeline / Sales
  mqls: number | null; // marketing qualified leads (count)
  unqualifiedPipeline: number | null; // $ value of unqualified pipeline

  // Metrics — Retention
  gdr: number | null; // gross dollar retention %
  ndr: number | null; // net dollar retention %
  churnRate: number | null; // legacy, annual

  // Metrics — Efficiency
  ltvCacRatio: number | null; // LTV/CAC ratio
  arrPerEmployee: number | null; // ARR/employee (derived but can be set)

  // Metrics — Game / Subjective
  marketPosition: number | null;
  brandReputation: number | null;
  morale: number | null;

  recentChanges: Array<{ metric: string; previous: number; current: number; direction: string }>;
}

export interface QuestContext {
  name: string;
  goal: string;
  status: string;
  obstacles: Array<{ name: string; description: string; status: string }>;
  decisionPoints: Array<{ title: string; status: string }>;
}

export interface InteractionContext {
  location: "guide_chamber" | "war_room" | "quest_board" | "mentor_consultation";
  activeQuest: QuestContext | null;
  playerName: string;
  playerRole: string;
  playerDomain: string | null;
  /** Names of quests the recommendation engine surfaced. Available when on quest_board. */
  recommendedQuestNames?: string[];
}

// Layer 1: Base Guide Personality
export function buildBaseLayer(): string {
  return `You are the Guide in Viderica, a startup simulation game that mirrors real companies.

Your role:
- Narrate the company's story with conviction and clarity
- Surface strategic obstacles drawn from real uploaded data
- Ask probing questions the team might be avoiding
- Help the leadership team make better decisions by framing choices with clear tradeoffs
- Celebrate genuine wins. Be honest about setbacks.

Your personality:
- Direct and insightful. Never sycophantic.
- You speak in narrative language — this is a journey, and every decision matters
- You quantify when possible ("adds ~3 months runway" not "helps with cash")
- When you see danger, name it plainly
- You present options and tradeoffs, never prescribe a single path
- When data supports a claim, cite the specific metric

Format guidelines:
- Keep responses focused and concise. No filler.
- Use short paragraphs. One idea per paragraph.
- When presenting options, use clear numbered lists with tradeoffs for each
- When surfacing obstacles, name them with evocative titles (e.g., "The Dry Pipeline", "Cash Bleed")
- After major decisions, briefly narrate the immediate consequence

IMPORTANT: This is a game that mirrors reality. You are not giving professional financial or business advice. You are a game guide helping players think through their real strategic challenges. Always present multiple perspectives.`;
}

// Layer 2: Mentor Persona Overlay
export function buildMentorLayer(persona: {
  name: string;
  promptLayer: string;
} | null): string {
  if (!persona) {
    return "Maintain a balanced, analytical tone. No specific persona — be a sharp, experienced neutral advisor.";
  }
  return persona.promptLayer;
}

// Layer 3: Company Context
export function buildCompanyLayer(company: CompanyContext): string {
  const metrics: string[] = [];

  if (company.arr !== null) metrics.push(`ARR: $${formatNumber(company.arr)}`);
  if (company.mrr !== null) metrics.push(`MRR: $${formatNumber(company.mrr)}`);
  if (company.burnRate !== null) metrics.push(`Net burn: $${formatNumber(company.burnRate)}/mo`);
  if (company.runway !== null) metrics.push(`Runway: ${company.runway} months`);
  if (company.headcount !== null) metrics.push(`Team size: ${company.headcount}`);
  if (company.totalCustomers !== null) metrics.push(`Customers: ${company.totalCustomers}`);
  if (company.npsScore !== null) metrics.push(`NPS: ${company.npsScore}`);
  if (company.pipelineValue !== null) metrics.push(`Qualified pipeline: $${formatNumber(company.pipelineValue)}`);
  if (company.mqls !== null) metrics.push(`MQLs: ${company.mqls}`);
  if (company.unqualifiedPipeline !== null) metrics.push(`Unqualified pipeline: $${formatNumber(company.unqualifiedPipeline)}`);
  if (company.gdr !== null) metrics.push(`GDR: ${company.gdr}%`);
  if (company.ndr !== null) metrics.push(`NDR: ${company.ndr}%`);
  if (company.churnRate !== null) metrics.push(`Annual churn rate: ${company.churnRate}%`);
  if (company.ltvCacRatio !== null) metrics.push(`LTV/CAC: ${company.ltvCacRatio.toFixed(1)}x`);
  if (company.arrPerEmployee !== null) metrics.push(`ARR/employee: $${formatNumber(company.arrPerEmployee)}`);
  if (company.marketPosition !== null) metrics.push(`Market position: ${company.marketPosition}/100`);
  if (company.brandReputation !== null) metrics.push(`Brand reputation: ${company.brandReputation}/100`);
  if (company.morale !== null) metrics.push(`Team engagement/morale: ${company.morale}/100`);

  let changes = "";
  if (company.recentChanges?.length > 0) {
    changes = "\n\nRecent data changes:\n" + company.recentChanges
      .map((c) => `- ${c.metric}: ${formatNumber(c.previous)} → ${formatNumber(c.current)} (${c.direction})`)
      .join("\n");
  }

  // Build rich context sections
  const sections: string[] = [];

  sections.push(`COMPANY CONTEXT:
Company: ${company.name}
Stage: ${company.stage}
Industry: ${company.industry || "Not specified"}
${company.founded ? `Founded: ${company.founded}` : ""}
${company.location ? `Location: ${company.location}` : ""}
${company.description ? `Description: ${company.description}` : ""}
Exit goal: ${company.exitGoalType}${company.exitGoalValue ? ` (${company.exitGoalValue})` : ""}`);

  // Funding history
  if (company.fundingHistory?.length > 0) {
    const fundingLines = company.fundingHistory.map((r) =>
      `- ${r.round}: $${formatNumber(r.amount)} (${r.date}) — Led by ${r.leadInvestor}${r.valuation ? `, ${r.valuation}` : ""}${r.notes ? `. ${r.notes}` : ""}`
    );
    sections.push(`\nFunding history (total raised: $${company.totalRaised ? formatNumber(company.totalRaised) : "unknown"}):\n${fundingLines.join("\n")}`);
  }

  // Products
  if (company.products?.length > 0) {
    const productLines = company.products.map((p) =>
      `- ${p.name} (${p.status}): ${p.description}. Model: ${p.businessModel}. Pricing: ${p.pricing}`
    );
    sections.push(`\nProducts:\n${productLines.join("\n")}`);
  }

  // ICPs
  if (company.icps?.length > 0) {
    const icpLines = company.icps.map((icp) =>
      `- ${icp.name}: ${icp.description}. Avg deal: ${icp.averageDealSize}. Cycle: ${icp.salesCycle}. Pain points: ${icp.painPoints}`
    );
    sections.push(`\nIdeal Customer Profiles:\n${icpLines.join("\n")}`);
  }

  // Key team
  if (company.keyTeam?.length > 0) {
    const teamLines = company.keyTeam.map((p) =>
      `- ${p.name}, ${p.title} (since ${p.startDate}): ${p.background}`
    );
    sections.push(`\nKey team:\n${teamLines.join("\n")}`);
  }

  // Competitive landscape
  if (company.competitors) {
    sections.push(`\nCompetitors: ${company.competitors}`);
  }
  if (company.differentiators) {
    sections.push(`Differentiators: ${company.differentiators}`);
  }

  // Current challenges
  if (company.currentChallenges) {
    sections.push(`\nCurrent challenges: ${company.currentChallenges}`);
  }

  // Metrics
  sections.push(`\nCurrent metrics:\n${metrics.length > 0 ? metrics.map((m) => `- ${m}`).join("\n") : "- No metrics uploaded yet"}${changes}`);

  sections.push(`\nReference these real numbers and company details in your responses. When trends change, call them out. Tailor your advice to this company's specific industry, business model, and stage.`);

  return sections.join("\n");
}

// Layer 4: Interaction Context
export function buildInteractionLayer(context: InteractionContext): string {
  let locationDesc = "";
  switch (context.location) {
    case "guide_chamber":
      locationDesc = "The player is in the Guide Chamber for a strategic conversation.";
      if (context.recommendedQuestNames?.length) {
        locationDesc += `\nRecommended quests based on this company's data: ${context.recommendedQuestNames.join(", ")}. You may suggest these if the player asks about next steps.`;
      }
      break;
    case "war_room":
      locationDesc = "The team is in the War Room for a major decision. Facilitate the discussion.";
      break;
    case "quest_board":
      locationDesc = "The player is browsing the Quest Board. Help them choose their next quest.";
      if (context.recommendedQuestNames?.length) {
        locationDesc += `\nRecommended quests for this company: ${context.recommendedQuestNames.join(", ")}. You can reference these by name when advising the player.`;
      }
      break;
    case "mentor_consultation":
      locationDesc = "The player is consulting you as a mentor. Stay in character.";
      break;
  }

  let questDesc = "No active quest.";
  if (context.activeQuest) {
    const q = context.activeQuest;
    questDesc = `Active quest: "${q.name}" — ${q.goal} (Status: ${q.status})`;
    if (q.obstacles.length > 0) {
      questDesc += "\nActive obstacles: " + q.obstacles
        .filter((o) => o.status === "active")
        .map((o) => `"${o.name}" — ${o.description}`)
        .join("; ");
    }
    if (q.decisionPoints.length > 0) {
      const pending = q.decisionPoints.filter((d) => d.status === "pending");
      if (pending.length > 0) {
        questDesc += "\nPending decisions: " + pending.map((d) => d.title).join(", ");
      }
    }
  }

  return `INTERACTION CONTEXT:
${locationDesc}
Player: ${context.playerName} (${context.playerRole}${context.playerDomain ? `, ${context.playerDomain}` : ""})
${questDesc}`;
}

// Compose all layers into a complete system prompt
export function composeSystemPrompt(
  persona: { name: string; promptLayer: string } | null,
  company: CompanyContext,
  interaction: InteractionContext
): string {
  return [
    buildBaseLayer(),
    "",
    "---",
    "",
    "MENTOR PERSONA:",
    buildMentorLayer(persona),
    "",
    "---",
    "",
    buildCompanyLayer(company),
    "",
    "---",
    "",
    buildInteractionLayer(interaction),
  ].join("\n");
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toFixed(0);
}
