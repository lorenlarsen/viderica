// Rule-based quest recommendation engine.
// Scores eligible templates against company state, exit goal, player stats.
// No AI calls — pure deterministic scoring.

import type { QuestTemplate, CompanyStage, ExitGoalAlignment } from "./quest-templates";
import { QUEST_TEMPLATES } from "./quest-templates";
import { allPrerequisitesMet, type PrereqContext } from "./quest-prerequisites";

// Stage ordering for range checks
const STAGE_ORDER: Record<CompanyStage, number> = {
  pre_seed: 0,
  seed: 1,
  series_a: 2,
  series_b: 3,
  growth: 4,
  late_stage: 5,
};

export interface ScoredQuest {
  template: QuestTemplate;
  score: number;
  reasons: string[];
  eligible: boolean;
}

/**
 * Score and rank quest templates by relevance to the current company.
 * Returns top N scored quests (eligible ones first, then ineligible).
 */
export function recommendQuests(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  company: Record<string, any>,
  playerStats: Record<string, number>,
  completedQuestTemplateIds: Set<string>,
  activeQuestTemplateId: string | null,
  maxResults: number = 3
): ScoredQuest[] {
  const ctx: PrereqContext = {
    completedQuestTemplateIds,
    playerStats,
    company,
  };

  const candidates = QUEST_TEMPLATES.filter((t) => {
    if (t.id === activeQuestTemplateId) return false;
    if (completedQuestTemplateIds.has(t.id)) return false;
    return true;
  });

  const scored: ScoredQuest[] = candidates.map((template) => {
    const eligible = allPrerequisitesMet(template.prerequisites, ctx);
    if (!eligible) {
      return { template, score: -1, reasons: ["Prerequisites not met"], eligible };
    }

    let score = 0;
    const reasons: string[] = [];

    // 1. Exit goal alignment (0–30 points)
    score += scoreGoalAlignment(template, company.exitGoalType as string, reasons);

    // 2. Stage fit (0–25 points)
    score += scoreStageFit(template, company.stage as string, reasons);

    // 3. Urgency signals from company data (0–25 points)
    score += scoreUrgency(template, company, reasons);

    // 4. Skill gap bonus (0–15 points)
    score += scoreSkillGap(template, playerStats, reasons);

    // 5. Difficulty appropriateness (0–5 points)
    const completedCount = completedQuestTemplateIds.size;
    const idealDifficulty = Math.min(1 + completedCount, 5);
    if (template.difficulty <= idealDifficulty + 1) {
      score += 5;
    }

    return { template, score, reasons, eligible };
  });

  // Sort: eligible first (by score desc), then ineligible
  return scored
    .filter((sq) => sq.eligible)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}

/**
 * Get all non-active, non-completed templates split into eligible vs locked.
 */
export function getEligibleQuests(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  company: Record<string, any>,
  playerStats: Record<string, number>,
  completedQuestTemplateIds: Set<string>,
  activeQuestTemplateId: string | null
): { eligible: QuestTemplate[]; locked: QuestTemplate[] } {
  const ctx: PrereqContext = {
    completedQuestTemplateIds,
    playerStats,
    company,
  };

  const eligible: QuestTemplate[] = [];
  const locked: QuestTemplate[] = [];

  for (const t of QUEST_TEMPLATES) {
    if (t.id === activeQuestTemplateId || completedQuestTemplateIds.has(t.id)) continue;
    if (allPrerequisitesMet(t.prerequisites, ctx)) {
      eligible.push(t);
    } else {
      locked.push(t);
    }
  }

  return { eligible, locked };
}

// --- Scoring helpers ---

function scoreGoalAlignment(
  template: QuestTemplate,
  exitGoalType: string | undefined,
  reasons: string[]
): number {
  if (template.goalAlignment.includes("any")) {
    reasons.push("Universally valuable");
    return 15;
  }
  if (exitGoalType && template.goalAlignment.includes(exitGoalType as ExitGoalAlignment)) {
    const goalLabel = exitGoalType.replace(/_/g, " ");
    reasons.push(`Aligned with your ${goalLabel} goal`);
    return 30;
  }
  return 0;
}

function scoreStageFit(
  template: QuestTemplate,
  stage: string | undefined,
  reasons: string[]
): number {
  if (!stage) return 10; // unknown stage gets moderate score
  const stageNum = STAGE_ORDER[stage as CompanyStage] ?? 1;
  const minNum = STAGE_ORDER[template.stageRange.min];
  const maxNum = STAGE_ORDER[template.stageRange.max];

  if (stageNum >= minNum && stageNum <= maxNum) {
    // Bonus for being in the sweet spot (center of range)
    const rangeSize = maxNum - minNum;
    if (rangeSize === 0) {
      reasons.push("Perfect stage match");
      return 25;
    }
    const distFromCenter = Math.abs(stageNum - (minNum + rangeSize / 2)) / (rangeSize / 2);
    const pts = Math.round(25 * (1 - distFromCenter * 0.5));
    reasons.push("Fits your current stage");
    return pts;
  }
  return 0;
}

function scoreUrgency(
  template: QuestTemplate,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  company: Record<string, any>,
  reasons: string[]
): number {
  let urgency = 0;

  // Fundraising urgency: low runway
  if (template.domain === "fundraising" && typeof company.runway === "number" && company.runway < 12) {
    urgency += 25;
    reasons.push(`Runway is ${Math.round(company.runway)} months — fundraising is urgent`);
  }

  // Revenue urgency: low ARR
  if (template.domain === "revenue" && typeof company.arr === "number" && company.arr < 1_000_000) {
    urgency += 15;
    reasons.push("Revenue growth is a priority");
  }

  // Product urgency: high churn
  if (template.domain === "product" && typeof company.churnRate === "number" && company.churnRate > 5) {
    urgency += 20;
    reasons.push(`Churn is ${company.churnRate}% — product health needs attention`);
  }

  // Team urgency: growing headcount
  if (template.domain === "team" && typeof company.headcount === "number" && company.headcount > 10) {
    urgency += 10;
    reasons.push("Team is growing — leadership structure matters");
  }

  // Profitability urgency: high burn with no fundraising path
  if (template.domain === "profitability" && typeof company.burnRate === "number" && company.burnRate > 0) {
    if (company.exitGoalType === "profitability") {
      urgency += 20;
      reasons.push("Profitability is your exit goal");
    }
  }

  // Operations urgency: burn efficiency
  if (template.domain === "operations" && typeof company.burnRate === "number" && company.burnRate > 0) {
    if (typeof company.runway === "number" && company.runway < 18) {
      urgency += 15;
      reasons.push("Operational efficiency extends your runway");
    }
  }

  return Math.min(urgency, 25); // cap at 25
}

function scoreSkillGap(
  template: QuestTemplate,
  playerStats: Record<string, number>,
  reasons: string[]
): number {
  const affectedStats = Object.keys(template.statsAffected);
  let gapScore = 0;

  for (const stat of affectedStats) {
    const currentVal = playerStats[stat] ?? 0;
    if (currentVal < 25) {
      gapScore += 10;
    } else if (currentVal < 50) {
      gapScore += 5;
    }
  }

  if (gapScore > 0) {
    reasons.push("Develops skills you need to strengthen");
  }

  return Math.min(gapScore, 15); // cap at 15
}
