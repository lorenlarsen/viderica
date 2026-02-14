import { redirect } from "next/navigation";
import { GameShell } from "@/components/game-shell";
import { DEMO_GAME_STATE, type GameState, type PlayerSession } from "@/lib/game/context";
import {
  getCurrentPlayer,
  hasSupabaseConfig,
  hasDatabaseConfig,
} from "@/lib/auth/get-current-player";

export default async function Home() {
  // Demo mode: no Supabase or no DB configured → use demo state
  if (!hasSupabaseConfig() || !hasDatabaseConfig()) {
    return <GameShell initialState={DEMO_GAME_STATE} />;
  }

  // Authenticated mode: resolve user → player → company
  const result = await getCurrentPlayer();

  // Not authenticated (middleware should have caught this, but just in case)
  if (!result) {
    redirect("/login");
  }

  // User exists but no player record → needs onboarding
  if (!result.player || !result.company) {
    redirect("/onboarding");
  }

  // Build GameState from DB records
  const { player, company, stats } = result;

  const session: PlayerSession = {
    playerId: player.id,
    companyId: company.id,
    userId: result.userId,
    role: player.role,
    domain: player.domain,
    email: result.email,
    playerName: player.name,
    isAdmin: player.isAdmin,
  };

  const initialState: GameState = {
    company: {
      // Core info from companies table
      name: company.name,
      stage: company.stage,
      industry: company.industry,
      exitGoalType: company.exitGoalType,
      exitGoalValue: company.exitGoalValue,
      description: company.description,
      founded: company.foundedDate,
      location: null, // Will come from metadata in Phase 2

      // Rich context — empty until Phase 2 persists metadata
      fundingHistory: [],
      totalRaised: null,
      products: [],
      icps: [],
      keyTeam: [],
      competitors: null,
      differentiators: null,
      currentChallenges: null,

      // Metrics — null until Phase 2 loads from company_metrics
      arr: null,
      mrr: null,
      cashBalance: null,
      burnRate: null,
      runway: null,
      headcount: null,
      totalCustomers: null,
      npsScore: null,
      pipelineValue: null,
      mqls: null,
      unqualifiedPipeline: null,
      gdr: null,
      ndr: null,
      churnRate: null,
      ltvCacRatio: null,
      arrPerEmployee: null,
      marketPosition: null,
      brandReputation: null,
      morale: null,
      recentChanges: [],
    },
    player: {
      id: player.id,
      name: player.name,
      role: player.role,
      domain: player.domain,
      stats: stats
        ? {
            technicalVision: stats.technicalVision,
            salesMastery: stats.salesMastery,
            financialAcumen: stats.financialAcumen,
            leadership: stats.leadership,
            fundraising: stats.fundraising,
            productSense: stats.productSense,
          }
        : {
            technicalVision: 0,
            salesMastery: 0,
            financialAcumen: 0,
            leadership: 0,
            fundraising: 0,
            productSense: 0,
          },
    },
    activeQuest: null,
    availableQuests: [],
    completedQuests: [],
    mentorId: "the_graham",
    events: [],
    sheetId: company.googleSheetsId ?? null,
    lastSheetSync: company.lastSheetsSync?.toISOString() ?? null,
  };

  return <GameShell initialState={initialState} session={session} />;
}
