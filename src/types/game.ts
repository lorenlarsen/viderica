// Core game types derived from SPEC.md Section 13

export type CompanyStage =
  | "pre_seed"
  | "seed"
  | "series_a"
  | "series_b"
  | "growth"
  | "late_stage";

export type ExitGoalType =
  | "ipo"
  | "acquisition"
  | "profitability"
  | "revenue_milestone"
  | "custom";

export type PlayerRole = "ceo" | "executive" | "advisor";

export type PlayerDomain =
  | "engineering"
  | "sales"
  | "finance"
  | "product"
  | "marketing"
  | "operations"
  | "people"
  | "custom";

export type QuestStatus =
  | "available"
  | "active"
  | "completed"
  | "failed"
  | "locked";

export type ObstacleSource = "data_generated" | "narrative" | "player_created";

export type ObstacleStatus = "active" | "resolved" | "escalated" | "expired";

export type DecisionStatus = "pending" | "in_progress" | "decided" | "expired";

export type CheckpointTrigger =
  | "quest_start"
  | "decision_point"
  | "milestone_reached"
  | "manual";

export type ScenarioStatus = "active" | "archived";

export type UploadType = "financial_monthly" | "metrics_weekly";

export type UploadStatus = "processing" | "validated" | "error" | "applied";

export type MetricSource = "upload" | "calculated" | "manual";

export type PeriodType = "weekly" | "monthly";

export type ConversationContext =
  | "guide_chamber"
  | "war_room"
  | "mentor_consultation"
  | "quest_briefing";

export type GameEventType =
  | "data_upload"
  | "decision"
  | "milestone_reached"
  | "quest_started"
  | "quest_completed"
  | "quest_failed"
  | "obstacle_surfaced"
  | "obstacle_resolved"
  | "stat_change"
  | "manual_override"
  | "scenario_created"
  | "player_joined"
  | "sync_session"
  | "guide_insight";

// RPG skill names
export type SkillName =
  | "technical_vision"
  | "sales_mastery"
  | "financial_acumen"
  | "leadership"
  | "fundraising"
  | "product_sense";

// Level thresholds (XP required for each level)
export const LEVEL_THRESHOLDS = [0, 10, 25, 45, 70, 100, 140, 190, 250, 325] as const;

export const LEVEL_TITLES = [
  "Novice",
  "Apprentice",
  "Practitioner",
  "Skilled",
  "Expert",
  "Master",
  "Veteran",
  "Elite",
  "Legendary",
  "Founder's Peak",
] as const;

export function getLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

export function getLevelTitle(xp: number): string {
  return LEVEL_TITLES[getLevel(xp) - 1];
}

// Data signal thresholds for obstacle generation
export const DATA_SIGNALS = {
  customer_exodus: { metric: "churn_rate", condition: "2x_previous" },
  cash_bleed: { metric: "burn_rate", condition: "120pct_plan" },
  dry_pipeline: { metric: "pipeline_value", condition: "30pct_drop" },
  loyalty_crisis: { metric: "nps_score", condition: "below_20" },
  growing_pains: { metric: "velocity_vs_headcount", condition: "inverse" },
  the_miss: { metric: "revenue_vs_forecast", condition: "20pct_miss" },
  the_clock: { metric: "runway_months", condition: "below_6" },
} as const;
