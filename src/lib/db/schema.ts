import {
  pgTable,
  uuid,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  decimal,
  jsonb,
  date,
  pgEnum,
} from "drizzle-orm/pg-core";

// --- Enums ---

export const companyStageEnum = pgEnum("company_stage", [
  "pre_seed",
  "seed",
  "series_a",
  "series_b",
  "growth",
  "late_stage",
]);

export const exitGoalTypeEnum = pgEnum("exit_goal_type", [
  "ipo",
  "acquisition",
  "profitability",
  "revenue_milestone",
  "custom",
]);

export const playerRoleEnum = pgEnum("player_role", [
  "ceo",
  "executive",
  "advisor",
]);

export const playerDomainEnum = pgEnum("player_domain", [
  "engineering",
  "sales",
  "finance",
  "product",
  "marketing",
  "operations",
  "people",
  "custom",
]);

export const questStatusEnum = pgEnum("quest_status", [
  "available",
  "active",
  "completed",
  "failed",
  "locked",
]);

export const obstacleSourceEnum = pgEnum("obstacle_source", [
  "data_generated",
  "narrative",
  "player_created",
]);

export const obstacleStatusEnum = pgEnum("obstacle_status", [
  "active",
  "resolved",
  "escalated",
  "expired",
]);

export const decisionStatusEnum = pgEnum("decision_status", [
  "pending",
  "in_progress",
  "decided",
  "expired",
]);

export const checkpointTriggerEnum = pgEnum("checkpoint_trigger", [
  "quest_start",
  "decision_point",
  "milestone_reached",
  "manual",
]);

export const scenarioStatusEnum = pgEnum("scenario_status", [
  "active",
  "archived",
]);

export const uploadTypeEnum = pgEnum("upload_type", [
  "financial_monthly",
  "metrics_weekly",
]);

export const uploadStatusEnum = pgEnum("upload_status", [
  "processing",
  "validated",
  "error",
  "applied",
]);

export const metricSourceEnum = pgEnum("metric_source", [
  "upload",
  "calculated",
  "manual",
]);

export const periodTypeEnum = pgEnum("period_type", ["weekly", "monthly"]);

export const conversationContextEnum = pgEnum("conversation_context", [
  "guide_chamber",
  "war_room",
  "mentor_consultation",
  "quest_briefing",
]);

export const gameEventTypeEnum = pgEnum("game_event_type", [
  "data_upload",
  "decision",
  "milestone_reached",
  "quest_started",
  "quest_completed",
  "quest_failed",
  "obstacle_surfaced",
  "obstacle_resolved",
  "stat_change",
  "manual_override",
  "scenario_created",
  "player_joined",
  "sync_session",
  "guide_insight",
]);

// --- Tables ---

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  industry: varchar("industry", { length: 255 }),
  stage: companyStageEnum("stage").notNull(),
  foundedDate: date("founded_date"),
  description: text("description"),
  logoUrl: text("logo_url"),
  exitGoalType: exitGoalTypeEnum("exit_goal_type").notNull(),
  exitGoalValue: varchar("exit_goal_value", { length: 255 }),
  exitGoalDeadline: date("exit_goal_deadline"),
  secondaryGoals: jsonb("secondary_goals").$type<string[]>(),
  googleSheetsId: varchar("google_sheets_id", { length: 500 }),
  lastSheetsSync: timestamp("last_sheets_sync"),
  // Team invite: domain-restricted invite link
  inviteCode: varchar("invite_code", { length: 32 }),
  emailDomain: varchar("email_domain", { length: 255 }),
  // Persisted game progress (quests, events, player stats)
  questState: jsonb("quest_state"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const players = pgTable("players", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  userId: uuid("user_id").notNull(), // Supabase auth user id
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  role: playerRoleEnum("role").notNull(),
  domain: playerDomainEnum("domain"),
  domainCustomName: varchar("domain_custom_name", { length: 255 }),
  avatarUrl: text("avatar_url"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  invitedAt: timestamp("invited_at").defaultNow(),
  joinedAt: timestamp("joined_at"),
});

export const playerStats = pgTable("player_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  playerId: uuid("player_id")
    .references(() => players.id)
    .notNull(),
  technicalVision: integer("technical_vision").default(0).notNull(),
  salesMastery: integer("sales_mastery").default(0).notNull(),
  financialAcumen: integer("financial_acumen").default(0).notNull(),
  leadership: integer("leadership").default(0).notNull(),
  fundraising: integer("fundraising").default(0).notNull(),
  productSense: integer("product_sense").default(0).notNull(),
  snapshotDate: date("snapshot_date").defaultNow().notNull(),
});

export const quests = pgTable("quests", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  narrativeDescription: text("narrative_description"),
  goal: text("goal").notNull(),
  successCriteria: jsonb("success_criteria").$type<
    Array<{ description: string; metricKey?: string; threshold?: number; manual?: boolean }>
  >(),
  estimatedDurationWeeks: integer("estimated_duration_weeks"),
  difficulty: integer("difficulty").default(3).notNull(),
  status: questStatusEnum("status").default("available").notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  outcomeNarrative: text("outcome_narrative"),
  prerequisites: jsonb("prerequisites").$type<
    Array<{ questId?: string; statName?: string; minValue?: number }>
  >(),
  statsAffected: jsonb("stats_affected").$type<
    Record<string, "increase" | "decrease">
  >(),
  isTemplate: boolean("is_template").default(false),
  templateId: varchar("template_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const milestones = pgTable("milestones", {
  id: uuid("id").primaryKey().defaultRandom(),
  questId: uuid("quest_id")
    .references(() => quests.id)
    .notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  criteria: jsonb("criteria").$type<{
    metricKey?: string;
    threshold?: number;
    manual?: boolean;
  }>(),
  isReached: boolean("is_reached").default(false).notNull(),
  reachedAt: timestamp("reached_at"),
  narrative: text("narrative"),
});

export const obstacles = pgTable("obstacles", {
  id: uuid("id").primaryKey().defaultRandom(),
  questId: uuid("quest_id").references(() => quests.id),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").notNull(),
  source: obstacleSourceEnum("source").notNull(),
  dataTrigger: jsonb("data_trigger").$type<{
    signal: string;
    currentValue: number;
    previousValue: number;
  }>(),
  status: obstacleStatusEnum("status").default("active").notNull(),
  resolution: text("resolution"),
  domain: playerDomainEnum("domain"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

export const decisionPoints = pgTable("decision_points", {
  id: uuid("id").primaryKey().defaultRandom(),
  questId: uuid("quest_id")
    .references(() => quests.id)
    .notNull(),
  obstacleId: uuid("obstacle_id").references(() => obstacles.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  guideFraming: text("guide_framing"),
  status: decisionStatusEnum("status").default("pending").notNull(),
  decidedBy: uuid("decided_by").references(() => players.id),
  decidedAt: timestamp("decided_at"),
  isSyncRequired: boolean("is_sync_required").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const choices = pgTable("choices", {
  id: uuid("id").primaryKey().defaultRandom(),
  decisionPointId: uuid("decision_point_id")
    .references(() => decisionPoints.id)
    .notNull(),
  label: varchar("label", { length: 500 }).notNull(),
  description: text("description").notNull(),
  predictedImpacts: jsonb("predicted_impacts").$type<
    Record<string, "up" | "down" | "neutral">
  >(),
  actualImpacts: jsonb("actual_impacts").$type<
    Record<string, number>
  >(),
  isSelected: boolean("is_selected").default(false).notNull(),
  votes: jsonb("votes").$type<Record<string, boolean>>(),
  guideCommentary: text("guide_commentary"),
  mentorCommentary: jsonb("mentor_commentary").$type<
    Record<string, string>
  >(),
});

export const checkpoints = pgTable("checkpoints", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  name: varchar("name", { length: 255 }),
  trigger: checkpointTriggerEnum("trigger").notNull(),
  gameStateSnapshot: jsonb("game_state_snapshot").notNull(),
  questId: uuid("quest_id").references(() => quests.id),
  decisionPointId: uuid("decision_point_id").references(
    () => decisionPoints.id
  ),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scenarios = pgTable("scenarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  checkpointId: uuid("checkpoint_id")
    .references(() => checkpoints.id)
    .notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  status: scenarioStatusEnum("status").default("active").notNull(),
  gameState: jsonb("game_state"),
  insights: jsonb("insights").$type<string[]>(),
  createdBy: uuid("created_by").references(() => players.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const mentorPersonas = pgTable("mentor_personas", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id").references(() => companies.id), // null for pre-built
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  philosophy: text("philosophy"),
  communicationStyle: text("communication_style"),
  keyPhrases: jsonb("key_phrases").$type<string[]>(),
  areasOfExpertise: jsonb("areas_of_expertise").$type<string[]>(),
  promptLayer: text("prompt_layer").notNull(),
  sourceMaterials: jsonb("source_materials").$type<
    Array<{ fileName: string; fileUrl: string }>
  >(),
  avatarUrl: text("avatar_url"),
  isPrebuilt: boolean("is_prebuilt").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const guideConversations = pgTable("guide_conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  playerId: uuid("player_id")
    .references(() => players.id)
    .notNull(),
  title: varchar("title", { length: 500 }),
  mentorId: varchar("mentor_id", { length: 100 }), // pre-built mentor string ID (e.g. "the_graham")
  mentorPersonaId: uuid("mentor_persona_id").references(
    () => mentorPersonas.id
  ),
  contextType: conversationContextEnum("context_type").notNull(),
  questId: uuid("quest_id").references(() => quests.id),
  messages: jsonb("messages")
    .$type<
      Array<{
        role: "user" | "assistant" | "system";
        content: string;
        timestamp: string;
        mentorId?: string;
      }>
    >()
    .default([])
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const dataUploads = pgTable("data_uploads", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  uploadedBy: uuid("uploaded_by")
    .references(() => players.id)
    .notNull(),
  uploadType: uploadTypeEnum("upload_type").notNull(),
  fileUrl: text("file_url"),
  fileName: varchar("file_name", { length: 500 }),
  status: uploadStatusEnum("status").default("processing").notNull(),
  validationErrors: jsonb("validation_errors").$type<
    Array<{ field: string; message: string; severity: "error" | "warning" }>
  >(),
  columnMapping: jsonb("column_mapping").$type<Record<string, string>>(),
  parsedData: jsonb("parsed_data"),
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gameEvents = pgTable("game_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  eventType: gameEventTypeEnum("event_type").notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  playerId: uuid("player_id").references(() => players.id),
  questId: uuid("quest_id").references(() => quests.id),
  data: jsonb("data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const companyMetrics = pgTable("company_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  date: date("date").notNull(),
  periodType: periodTypeEnum("period_type").notNull(),
  arr: decimal("arr", { precision: 15, scale: 2 }),
  mrr: decimal("mrr", { precision: 15, scale: 2 }),
  burnRate: decimal("burn_rate", { precision: 15, scale: 2 }),
  cashBalance: decimal("cash_balance", { precision: 15, scale: 2 }),
  runwayMonths: decimal("runway_months", { precision: 5, scale: 1 }),
  headcount: integer("headcount"),
  totalCustomers: integer("total_customers"),
  newCustomers: integer("new_customers"),
  churnedCustomers: integer("churned_customers"),
  churnRate: decimal("churn_rate", { precision: 5, scale: 2 }),
  npsScore: integer("nps_score"),
  pipelineValue: decimal("pipeline_value", { precision: 15, scale: 2 }),
  deploymentFrequency: integer("deployment_frequency"),
  marketPosition: integer("market_position"),
  brandReputation: integer("brand_reputation"),
  morale: integer("morale"),
  productVelocity: integer("product_velocity"),
  source: metricSourceEnum("source").notNull(),
  dataUploadId: uuid("data_upload_id").references(() => dataUploads.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
