"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from "react";
import type { CompanyContext } from "@/lib/ai/prompt-layers";
import { QUEST_TEMPLATES, type QuestTemplate } from "@/lib/game/quest-templates";
import { allPrerequisitesMet } from "@/lib/game/quest-prerequisites";
import { recommendQuests, getEligibleQuests, type ScoredQuest } from "@/lib/game/quest-recommender";

// --- Types ---

/** Server-resolved identity: who is this user in the game? */
export interface PlayerSession {
  playerId: string;
  companyId: string;
  userId: string;
  role: string;
  domain: string | null;
  email: string;
  playerName: string;
  isAdmin: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  role: string;
  domain: string | null;
  stats: {
    technicalVision: number;
    salesMastery: number;
    financialAcumen: number;
    leadership: number;
    fundraising: number;
    productSense: number;
  };
}

export interface SuccessCriterion {
  description: string;
  metricKey?: string;
  threshold?: number;
  operator?: "gte" | "lte" | "gt" | "lt";
  manual?: boolean;
}

export interface QuestChoice {
  label: string;
  description: string;
  predictedImpacts: Record<string, "up" | "down" | "neutral">;
}

export interface QuestDecisionPoint {
  id: string;
  title: string;
  description: string;
  status: string;
  choices: QuestChoice[];
  chosenIndex: number | null;
}

export interface QuestObstacle {
  id: string;
  name: string;
  description: string;
  status: string;
}

export interface QuestState {
  id: string;
  templateId: string;
  name: string;
  goal: string;
  status: string;
  difficulty: number;
  startedAt: string | null;
  successCriteria: SuccessCriterion[];
  manualCriteriaMet: string[]; // descriptions of manual criteria the player checked off
  obstacles: QuestObstacle[];
  decisionPoints: QuestDecisionPoint[];
  statsAffected: Record<string, "increase" | "decrease">;
  retroactiveNote?: string; // present only on retroactively completed quests
}

export interface GameEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface GameState {
  company: CompanyContext;
  player: PlayerState;
  activeQuest: QuestState | null;
  availableQuests: QuestState[];
  completedQuests: QuestState[];
  mentorId: string;
  events: GameEvent[];
  sheetId: string | null;
  lastSheetSync: string | null;
}

// --- Helpers ---

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function addEvent(events: GameEvent[], type: string, title: string, description: string): GameEvent[] {
  return [
    {
      id: makeId(),
      type,
      title,
      description,
      createdAt: new Date().toISOString(),
    },
    ...events,
  ];
}

function questFromTemplate(template: QuestTemplate): QuestState {
  return {
    id: `quest-${makeId()}`,
    templateId: template.id,
    name: template.name,
    goal: template.goal,
    status: "active",
    difficulty: template.difficulty,
    startedAt: new Date().toISOString(),
    successCriteria: template.successCriteria,
    manualCriteriaMet: [],
    obstacles: template.obstacles.map((o, i) => ({
      id: `obs-${makeId()}-${i}`,
      name: o.name,
      description: o.description,
      status: "active",
    })),
    decisionPoints: template.decisionPoints.map((dp, i) => ({
      id: `dp-${makeId()}-${i}`,
      title: dp.title,
      description: dp.description,
      status: "pending",
      choices: dp.choices,
      chosenIndex: null,
    })),
    statsAffected: template.statsAffected,
  };
}

/** Check if a single metric-based criterion is met */
function isCriterionMet(
  criterion: SuccessCriterion,
  company: CompanyContext,
  manualCriteriaMet: string[]
): boolean {
  if (criterion.manual) {
    return manualCriteriaMet.includes(criterion.description);
  }
  if (!criterion.metricKey || criterion.threshold === undefined || !criterion.operator) {
    return false;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const value = (company as any)[criterion.metricKey];
  if (typeof value !== "number") return false;

  switch (criterion.operator) {
    case "gte":
      return value >= criterion.threshold;
    case "lte":
      return value <= criterion.threshold;
    case "gt":
      return value > criterion.threshold;
    case "lt":
      return value < criterion.threshold;
    default:
      return false;
  }
}

// --- Demo State ---

export const DEMO_GAME_STATE: GameState = {
  company: {
    name: "Acme AI",
    stage: "seed",
    industry: "AI/ML",
    exitGoalType: "acquisition",
    exitGoalValue: "$100M+ acquisition",
    description: null,
    founded: null,
    location: null,
    fundingHistory: [],
    totalRaised: null,
    products: [],
    icps: [],
    keyTeam: [],
    competitors: null,
    differentiators: null,
    currentChallenges: null,
    arr: 480000,
    mrr: 40000,
    cashBalance: 1440000,
    burnRate: 120000,
    runway: 12,
    headcount: 14,
    totalCustomers: 45,
    npsScore: 42,
    pipelineValue: 320000,
    mqls: null,
    unqualifiedPipeline: null,
    gdr: null,
    ndr: null,
    churnRate: 3.2,
    ltvCacRatio: null,
    arrPerEmployee: null,
    marketPosition: 35,
    brandReputation: 40,
    morale: 72,
    recentChanges: [
      { metric: "MRR", previous: 36000, current: 40000, direction: "up" },
      { metric: "Pipeline", previous: 380000, current: 320000, direction: "down" },
      { metric: "Headcount", previous: 12, current: 14, direction: "up" },
    ],
  },
  player: {
    id: "demo-player",
    name: "Founder",
    role: "ceo",
    domain: null,
    stats: {
      technicalVision: 25,
      salesMastery: 15,
      financialAcumen: 30,
      leadership: 20,
      fundraising: 10,
      productSense: 35,
    },
  },
  activeQuest: null,
  availableQuests: [],
  completedQuests: [],
  mentorId: "the_graham",
  events: [],
  sheetId: null,
  lastSheetSync: null,
};

// --- Editable Metrics ---

export type EditableMetric =
  | "arr"
  | "mrr"
  | "cashBalance"
  | "burnRate"
  | "runway"
  | "headcount"
  | "totalCustomers"
  | "churnRate"
  | "npsScore"
  | "pipelineValue"
  | "mqls"
  | "unqualifiedPipeline"
  | "gdr"
  | "ndr"
  | "ltvCacRatio"
  | "arrPerEmployee"
  | "marketPosition"
  | "brandReputation"
  | "morale";

// --- Context ---

interface GameContextType {
  state: GameState;
  session: PlayerSession | null;
  setState: React.Dispatch<React.SetStateAction<GameState>>;
  updateMetric: (metric: EditableMetric, value: number) => void;
  updateCompanyInfo: (updates: Partial<Pick<CompanyContext, "name" | "stage" | "industry" | "exitGoalType" | "exitGoalValue">>) => void;
  setMentorId: (mentorId: string) => void;
  setSheetId: (id: string | null) => void;
  syncFromSheet: () => Promise<{ success: boolean; warnings: string[] }>;
  startQuest: (templateId: string) => void;
  makeDecision: (decisionPointId: string, choiceIndex: number) => void;
  resolveObstacle: (obstacleId: string) => void;
  toggleManualCriterion: (description: string) => void;
  completeQuest: () => void;
  abandonQuest: () => void;
  allCriteriaMet: () => boolean;
  getRecommendedQuests: () => ScoredQuest[];
  getQuestLibrary: () => { eligible: QuestTemplate[]; locked: QuestTemplate[] };
  retroactiveCompleteQuest: (templateId: string, note?: string) => void;
  loadQuestState: () => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children, initialState, session = null }: { children: ReactNode; initialState?: GameState; session?: PlayerSession | null }) {
  const [state, setState] = useState<GameState>(initialState ?? DEMO_GAME_STATE);

  function updateMetric(metric: EditableMetric, value: number) {
    setState((prev) => {
      const previous = prev.company[metric];
      const direction = previous !== null && value > previous ? "up" : previous !== null && value < previous ? "down" : "flat";
      const change = {
        metric,
        previous: previous ?? 0,
        current: value,
        direction,
      };
      const recentChanges = [change, ...prev.company.recentChanges.filter((c) => c.metric !== metric)].slice(0, 10);
      return {
        ...prev,
        company: { ...prev.company, [metric]: value, recentChanges },
      };
    });
  }

  function updateCompanyInfo(updates: Partial<Pick<CompanyContext, "name" | "stage" | "industry" | "exitGoalType" | "exitGoalValue">>) {
    setState((prev) => ({
      ...prev,
      company: { ...prev.company, ...updates },
    }));
  }

  function setMentorId(mentorId: string) {
    setState((prev) => ({
      ...prev,
      mentorId,
    }));
  }

  function setSheetId(id: string | null) {
    setState((prev) => ({
      ...prev,
      sheetId: id,
    }));
  }

  async function syncFromSheet(): Promise<{ success: boolean; warnings: string[] }> {
    if (!state.sheetId) return { success: false, warnings: ["No sheet connected"] };

    try {
      const res = await fetch("/api/sheets/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadsheetId: state.sheetId }),
      });

      if (!res.ok) {
        const text = await res.text();
        return { success: false, warnings: [text] };
      }

      const { data, warnings } = await res.json();

      // Persist sync timestamp to DB
      fetch("/api/company/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncOnly: true }),
      }).catch(() => {}); // fire-and-forget

      setState((prev) => ({
        ...prev,
        company: { ...prev.company, ...data },
        lastSheetSync: new Date().toISOString(),
      }));

      return { success: true, warnings: warnings ?? [] };
    } catch (err) {
      return { success: false, warnings: [(err as Error).message] };
    }
  }

  function startQuest(templateId: string) {
    const template = QUEST_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;

    setState((prev) => {
      if (prev.activeQuest) return prev; // can't start while one is active

      // Enforce prerequisites
      const completedIds = new Set(prev.completedQuests.filter((q) => q.status === "completed").map((q) => q.templateId));
      const prereqsMet = allPrerequisitesMet(template.prerequisites, {
        completedQuestTemplateIds: completedIds,
        playerStats: prev.player.stats,
        company: prev.company,
      });
      if (!prereqsMet) return prev;

      const quest = questFromTemplate(template);
      return {
        ...prev,
        activeQuest: quest,
        events: addEvent(
          prev.events,
          "quest_started",
          `Quest started: ${template.name}`,
          template.goal
        ),
      };
    });
  }

  function makeDecision(decisionPointId: string, choiceIndex: number) {
    setState((prev) => {
      if (!prev.activeQuest) return prev;

      const dp = prev.activeQuest.decisionPoints.find((d) => d.id === decisionPointId);
      if (!dp || dp.status !== "pending") return prev;

      const choice = dp.choices[choiceIndex];
      if (!choice) return prev;

      // Update the decision point
      const updatedDPs = prev.activeQuest.decisionPoints.map((d) =>
        d.id === decisionPointId
          ? { ...d, status: "decided", chosenIndex: choiceIndex }
          : d
      );

      // Apply predicted impacts to player stats
      const statUpdates = { ...prev.player.stats };
      const XP_PER_IMPACT = 5;
      for (const [key, direction] of Object.entries(choice.predictedImpacts)) {
        const statKey = key as keyof typeof statUpdates;
        if (statKey in statUpdates) {
          if (direction === "up") statUpdates[statKey] += XP_PER_IMPACT;
          if (direction === "down") statUpdates[statKey] = Math.max(0, statUpdates[statKey] - XP_PER_IMPACT);
        }
      }

      return {
        ...prev,
        activeQuest: { ...prev.activeQuest, decisionPoints: updatedDPs },
        player: { ...prev.player, stats: statUpdates },
        events: addEvent(
          prev.events,
          "decision",
          `Decision: ${dp.title}`,
          `Chose "${choice.label}"`
        ),
      };
    });
  }

  function resolveObstacle(obstacleId: string) {
    setState((prev) => {
      if (!prev.activeQuest) return prev;

      const obs = prev.activeQuest.obstacles.find((o) => o.id === obstacleId);
      if (!obs || obs.status !== "active") return prev;

      const updatedObs = prev.activeQuest.obstacles.map((o) =>
        o.id === obstacleId ? { ...o, status: "resolved" } : o
      );

      return {
        ...prev,
        activeQuest: { ...prev.activeQuest, obstacles: updatedObs },
        events: addEvent(
          prev.events,
          "obstacle_resolved",
          `Obstacle resolved: ${obs.name}`,
          obs.description
        ),
      };
    });
  }

  function toggleManualCriterion(description: string) {
    setState((prev) => {
      if (!prev.activeQuest) return prev;
      const met = prev.activeQuest.manualCriteriaMet;
      const updated = met.includes(description)
        ? met.filter((d) => d !== description)
        : [...met, description];
      return {
        ...prev,
        activeQuest: { ...prev.activeQuest, manualCriteriaMet: updated },
      };
    });
  }

  function allCriteriaMet(): boolean {
    if (!state.activeQuest) return false;
    return state.activeQuest.successCriteria.every((c) =>
      isCriterionMet(c, state.company, state.activeQuest!.manualCriteriaMet)
    );
  }

  function completeQuest() {
    setState((prev) => {
      if (!prev.activeQuest) return prev;

      const quest = prev.activeQuest;
      const completedQuest: QuestState = { ...quest, status: "completed" };

      // Apply stat rewards from statsAffected
      const statUpdates = { ...prev.player.stats };
      const XP_REWARD = 10;
      for (const [key, direction] of Object.entries(quest.statsAffected)) {
        const statKey = key as keyof typeof statUpdates;
        if (statKey in statUpdates) {
          if (direction === "increase") statUpdates[statKey] += XP_REWARD;
          if (direction === "decrease") statUpdates[statKey] = Math.max(0, statUpdates[statKey] - XP_REWARD);
        }
      }

      return {
        ...prev,
        activeQuest: null,
        completedQuests: [...prev.completedQuests, completedQuest],
        player: { ...prev.player, stats: statUpdates },
        events: addEvent(
          prev.events,
          "quest_completed",
          `Quest completed: ${quest.name}`,
          `Achieved: ${quest.goal}`
        ),
      };
    });
  }

  function abandonQuest() {
    setState((prev) => {
      if (!prev.activeQuest) return prev;
      const quest = prev.activeQuest;
      const failedQuest: QuestState = { ...quest, status: "failed" };
      return {
        ...prev,
        activeQuest: null,
        completedQuests: [...prev.completedQuests, failedQuest],
        events: addEvent(
          prev.events,
          "quest_failed",
          `Quest abandoned: ${quest.name}`,
          quest.goal
        ),
      };
    });
  }

  function retroactiveCompleteQuest(templateId: string, note?: string) {
    const template = QUEST_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;

    setState((prev) => {
      // Don't complete the same quest twice
      if (prev.completedQuests.some((q) => q.templateId === templateId && q.status === "completed")) {
        return prev;
      }

      const quest: QuestState = {
        id: `quest-${makeId()}`,
        templateId: template.id,
        name: template.name,
        goal: template.goal,
        status: "completed",
        difficulty: template.difficulty,
        startedAt: null,
        successCriteria: template.successCriteria,
        manualCriteriaMet: template.successCriteria.filter((c) => c.manual).map((c) => c.description),
        obstacles: [],
        decisionPoints: [],
        statsAffected: template.statsAffected,
        retroactiveNote: note ?? "",
      };

      // Apply stat rewards (same as completeQuest)
      const statUpdates = { ...prev.player.stats };
      const XP_REWARD = 10;
      for (const [key, direction] of Object.entries(template.statsAffected)) {
        const statKey = key as keyof typeof statUpdates;
        if (statKey in statUpdates) {
          if (direction === "increase") statUpdates[statKey] += XP_REWARD;
          if (direction === "decrease") statUpdates[statKey] = Math.max(0, statUpdates[statKey] - XP_REWARD);
        }
      }

      const description = note
        ? `Previously completed: ${template.goal}. Note: ${note}`
        : `Previously completed: ${template.goal}`;

      return {
        ...prev,
        completedQuests: [...prev.completedQuests, quest],
        player: { ...prev.player, stats: statUpdates },
        events: addEvent(prev.events, "quest_retroactive", `Quest completed (retroactive): ${template.name}`, description),
      };
    });
  }

  function getRecommendedQuests(): ScoredQuest[] {
    const completedIds = new Set(
      state.completedQuests.filter((q) => q.status === "completed").map((q) => q.templateId)
    );
    return recommendQuests(
      state.company,
      state.player.stats,
      completedIds,
      state.activeQuest?.templateId ?? null,
      3
    );
  }

  function getQuestLibrary() {
    const completedIds = new Set(
      state.completedQuests.filter((q) => q.status === "completed").map((q) => q.templateId)
    );
    return getEligibleQuests(
      state.company,
      state.player.stats,
      completedIds,
      state.activeQuest?.templateId ?? null
    );
  }

  // --- Quest state persistence ---

  const loadQuestState = useCallback(async () => {
    if (!session) return; // demo mode — no persistence
    try {
      const res = await fetch("/api/company/quest-state");
      if (!res.ok) return;
      const { questState } = await res.json();
      if (!questState) return;

      setState((prev) => ({
        ...prev,
        activeQuest: (questState.activeQuest as QuestState | null) ?? null,
        completedQuests: (questState.completedQuests as QuestState[]) ?? [],
        events: questState.events ?? prev.events,
        player: {
          ...prev.player,
          stats: questState.playerStats
            ? { ...prev.player.stats, ...questState.playerStats }
            : prev.player.stats,
        },
      }));
    } catch {
      // silently fail — state stays as initialized
    }
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save quest state to DB when it changes (debounced)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    // Skip saving on initial render and during load
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    if (!session) return; // demo mode

    // Debounce: save 500ms after last change
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const questState = {
        activeQuest: state.activeQuest,
        completedQuests: state.completedQuests,
        events: state.events,
        playerStats: state.player.stats,
      };

      fetch("/api/company/quest-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questState }),
      }).catch(() => {}); // fire-and-forget
    }, 500);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [state.activeQuest, state.completedQuests, state.events, state.player.stats, session]);

  return (
    <GameContext.Provider
      value={{
        state,
        session,
        setState,
        updateMetric,
        updateCompanyInfo,
        setMentorId,
        setSheetId,
        syncFromSheet,
        startQuest,
        makeDecision,
        resolveObstacle,
        toggleManualCriterion,
        completeQuest,
        abandonQuest,
        allCriteriaMet,
        getRecommendedQuests,
        getQuestLibrary,
        retroactiveCompleteQuest,
        loadQuestState,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextType {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
