"use client";

import { useState } from "react";
import { useGame, type QuestDecisionPoint, type SuccessCriterion } from "@/lib/game/context";
import type { QuestTemplate } from "@/lib/game/quest-templates";
import { describePrerequisite } from "@/lib/game/quest-prerequisites";
import type { ScoredQuest } from "@/lib/game/quest-recommender";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RetroactiveCompleteDialog } from "@/components/retroactive-complete-dialog";

// --- Success Criteria ---

function CriterionRow({
  criterion,
  isMet,
  isManualMet,
  onToggleManual,
}: {
  criterion: SuccessCriterion;
  isMet: boolean;
  isManualMet: boolean;
  onToggleManual: () => void;
}) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-neutral-800 last:border-0">
      {criterion.manual ? (
        <button
          onClick={onToggleManual}
          className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-xs ${
            isManualMet
              ? "bg-emerald-600 border-emerald-500 text-white"
              : "border-neutral-600 hover:border-neutral-400"
          }`}
        >
          {isManualMet ? "✓" : ""}
        </button>
      ) : (
        <span className={`mt-0.5 text-sm flex-shrink-0 ${isMet ? "text-emerald-400" : "text-neutral-600"}`}>
          {isMet ? "✓" : "○"}
        </span>
      )}
      <span className={`text-sm ${isMet || isManualMet ? "text-neutral-300" : "text-neutral-500"}`}>
        {criterion.description}
      </span>
    </div>
  );
}

// --- Decision Point ---

function DecisionPointCard({
  dp,
  onDecide,
}: {
  dp: QuestDecisionPoint;
  onDecide: (choiceIndex: number) => void;
}) {
  const [confirmIndex, setConfirmIndex] = useState<number | null>(null);

  if (dp.status === "decided" && dp.chosenIndex !== null) {
    const chosen = dp.choices[dp.chosenIndex];
    return (
      <div className="bg-neutral-800/50 border border-neutral-700 rounded-md p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-emerald-400 text-sm">✓</span>
          <span className="text-sm font-medium text-neutral-300">{dp.title}</span>
        </div>
        <p className="text-xs text-neutral-500 ml-6">
          Decided: <span className="text-neutral-400">{chosen?.label}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="bg-amber-950/20 border border-amber-900/40 rounded-md p-4 space-y-3">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-amber-400 text-sm">◆</span>
          <span className="text-sm font-semibold text-amber-200">{dp.title}</span>
          <Badge className="bg-amber-900/50 text-amber-300 border-amber-700 text-xs">
            Needs Decision
          </Badge>
        </div>
        <p className="text-xs text-neutral-400 ml-6">{dp.description}</p>
      </div>

      <div className="space-y-2 ml-6">
        {dp.choices.map((choice, i) => (
          <div
            key={i}
            className={`rounded-md border p-3 transition-colors ${
              confirmIndex === i
                ? "border-amber-500 bg-amber-950/40"
                : "border-neutral-700 bg-neutral-800/50 hover:border-neutral-600"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm font-medium text-neutral-200">{choice.label}</div>
                <p className="text-xs text-neutral-500 mt-0.5">{choice.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {Object.entries(choice.predictedImpacts).map(([stat, direction]) => (
                    <span
                      key={stat}
                      className={`text-xs px-1.5 py-0.5 rounded ${
                        direction === "up"
                          ? "bg-emerald-950/50 text-emerald-400"
                          : direction === "down"
                          ? "bg-red-950/50 text-red-400"
                          : "bg-neutral-800 text-neutral-500"
                      }`}
                    >
                      {direction === "up" ? "↑" : direction === "down" ? "↓" : "—"} {stat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex-shrink-0">
                {confirmIndex === i ? (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      className="bg-amber-700 hover:bg-amber-600 text-white text-xs h-7"
                      onClick={() => {
                        onDecide(i);
                        setConfirmIndex(null);
                      }}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-neutral-400 text-xs h-7"
                      onClick={() => setConfirmIndex(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-xs h-7"
                    onClick={() => setConfirmIndex(i)}
                  >
                    Choose
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Domain badge color ---
function domainColor(domain: string): string {
  switch (domain) {
    case "fundraising": return "bg-violet-900/50 text-violet-300 border-violet-700";
    case "revenue": return "bg-emerald-900/50 text-emerald-300 border-emerald-700";
    case "product": return "bg-blue-900/50 text-blue-300 border-blue-700";
    case "team": return "bg-orange-900/50 text-orange-300 border-orange-700";
    case "go_to_market": return "bg-cyan-900/50 text-cyan-300 border-cyan-700";
    case "operations": return "bg-neutral-800 text-neutral-300 border-neutral-600";
    case "profitability": return "bg-yellow-900/50 text-yellow-300 border-yellow-700";
    default: return "bg-neutral-800 text-neutral-400 border-neutral-700";
  }
}

function domainLabel(domain: string): string {
  return domain.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// --- Recommended Quest Card ---

function RecommendedQuestCard({
  scored,
  hasActiveQuest,
  onStart,
  onAlreadyDone,
}: {
  scored: ScoredQuest;
  hasActiveQuest: boolean;
  onStart: () => void;
  onAlreadyDone: () => void;
}) {
  const { template, reasons } = scored;
  return (
    <Card className="bg-neutral-900 border-indigo-800/50 ring-1 ring-indigo-900/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm text-indigo-200">
            {template.name}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge className={domainColor(template.domain)}>
              {domainLabel(template.domain)}
            </Badge>
            <span className="text-xs text-neutral-500">
              {"⭐".repeat(template.difficulty)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-neutral-400 leading-relaxed">
          {template.narrativeDescription}
        </p>

        {/* Recommendation reasons */}
        <div className="flex flex-wrap gap-1.5">
          {reasons.map((reason, i) => (
            <span
              key={i}
              className="text-xs px-2 py-0.5 rounded-full bg-indigo-950/50 text-indigo-300 border border-indigo-800/50"
            >
              {reason}
            </span>
          ))}
        </div>

        {/* Success criteria preview */}
        <div className="text-xs text-neutral-500">
          <span className="font-medium text-neutral-400">Win conditions:</span>{" "}
          {template.successCriteria.map((c) => c.description).join(" • ")}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500">
              ~{template.estimatedDurationWeeks} weeks
            </span>
            <span className="text-xs text-neutral-600">•</span>
            <span className="text-xs text-neutral-500">
              {template.obstacles.length} obstacles
            </span>
            <span className="text-xs text-neutral-600">•</span>
            <span className="text-xs text-neutral-500">
              {template.decisionPoints.length} decisions
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="text-neutral-500 hover:text-neutral-300 text-xs h-7"
              onClick={onAlreadyDone}
            >
              Already Done
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={
                hasActiveQuest
                  ? "border-neutral-800 text-neutral-600 cursor-not-allowed"
                  : "border-indigo-700 text-indigo-300 hover:bg-indigo-900/50"
              }
              disabled={hasActiveQuest}
              onClick={onStart}
            >
              {hasActiveQuest ? "Quest Active" : "Start Quest"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Browse Quest Card (simpler, for the collapsible "Browse All") ---

function BrowseQuestCard({
  template,
  hasActiveQuest,
  onStart,
  onAlreadyDone,
}: {
  template: QuestTemplate;
  hasActiveQuest: boolean;
  onStart: () => void;
  onAlreadyDone: () => void;
}) {
  return (
    <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm text-neutral-200">
            {template.name}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge className={domainColor(template.domain)}>
              {domainLabel(template.domain)}
            </Badge>
            <span className="text-xs text-neutral-500">
              {"⭐".repeat(template.difficulty)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-neutral-400 leading-relaxed">
          {template.narrativeDescription}
        </p>

        <div className="text-xs text-neutral-500">
          <span className="font-medium text-neutral-400">Win conditions:</span>{" "}
          {template.successCriteria.map((c) => c.description).join(" • ")}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500">
              ~{template.estimatedDurationWeeks} weeks
            </span>
            <span className="text-xs text-neutral-600">•</span>
            <span className="text-xs text-neutral-500">
              {template.obstacles.length} obstacles
            </span>
            <span className="text-xs text-neutral-600">•</span>
            <span className="text-xs text-neutral-500">
              {template.decisionPoints.length} decisions
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="text-neutral-500 hover:text-neutral-300 text-xs h-7"
              onClick={onAlreadyDone}
            >
              Already Done
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={
                hasActiveQuest
                  ? "border-neutral-800 text-neutral-600 cursor-not-allowed"
                  : "border-indigo-700 text-indigo-300 hover:bg-indigo-900/50"
              }
              disabled={hasActiveQuest}
              onClick={onStart}
            >
              {hasActiveQuest ? "Quest Active" : "Start Quest"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Locked Quest Card ---

function LockedQuestCard({ template, onAlreadyDone }: { template: QuestTemplate; onAlreadyDone: () => void }) {
  return (
    <Card className="bg-neutral-900/50 border-neutral-800 opacity-70">
      <CardContent className="py-3">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="text-neutral-600 text-sm">🔒</span>
            <span className="text-sm text-neutral-400">{template.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="ghost"
              className="text-neutral-500 hover:text-neutral-300 text-xs"
              onClick={onAlreadyDone}
            >
              Already Done
            </Button>
            <Badge className={domainColor(template.domain)}>
              {domainLabel(template.domain)}
            </Badge>
          </div>
        </div>
        {template.prerequisites.length > 0 && (
          <p className="text-xs text-neutral-600 ml-6">
            Requires: {template.prerequisites.map((p) => describePrerequisite(p)).join(", ")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// --- Collapsible Section ---

function CollapsibleSection({
  title,
  count,
  defaultOpen = false,
  children,
}: {
  title: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full text-left mb-3"
      >
        <span className="text-xs text-neutral-600">{open ? "▼" : "▶"}</span>
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
          {title}
        </h3>
        <span className="text-xs text-neutral-600">({count})</span>
      </button>
      {open && children}
    </div>
  );
}

// --- Main Component ---

export function QuestBoard() {
  const {
    state,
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
  } = useGame();
  const { activeQuest, completedQuests, company } = state;
  const [retroactiveTarget, setRetroactiveTarget] = useState<QuestTemplate | null>(null);

  // Evaluate criteria for active quest
  const criteriaResults = activeQuest?.successCriteria.map((c) => {
    if (c.manual) {
      return activeQuest.manualCriteriaMet.includes(c.description);
    }
    if (!c.metricKey || c.threshold === undefined || !c.operator) return false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = (company as any)[c.metricKey];
    if (typeof value !== "number") return false;
    switch (c.operator) {
      case "gte": return value >= c.threshold;
      case "lte": return value <= c.threshold;
      case "gt": return value > c.threshold;
      case "lt": return value < c.threshold;
      default: return false;
    }
  }) ?? [];

  const metCount = criteriaResults.filter(Boolean).length;
  const totalCount = criteriaResults.length;

  // Recommendations and library
  const recommended = getRecommendedQuests();
  const { eligible, locked } = getQuestLibrary();

  // "Browse All" = eligible quests that are NOT in the recommended list
  const recommendedIds = new Set(recommended.map((sq) => sq.template.id));
  const browseAll = eligible.filter((t) => t.id !== activeQuest?.templateId && !recommendedIds.has(t.id));

  const hasActiveQuest = !!activeQuest;

  return (
    <div className="h-full flex flex-col">
      <header className="border-b border-neutral-800 bg-neutral-900/50 px-6 py-3">
        <h2 className="text-lg font-semibold">Quest Board</h2>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Active Quest */}
          {activeQuest && (
            <div>
              <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
                Active Quest
              </h3>
              <Card className="bg-neutral-900 border-amber-800/50 ring-1 ring-amber-900/30">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg text-amber-200">
                      {activeQuest.name}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-amber-900/50 text-amber-300 border-amber-700">
                        Active
                      </Badge>
                      <Badge variant="outline" className="border-neutral-700 text-neutral-400">
                        {"⭐".repeat(activeQuest.difficulty)}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-sm text-neutral-300">{activeQuest.goal}</p>

                  {/* Success Criteria */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold text-neutral-500 uppercase">
                        Success Criteria
                      </h4>
                      <span className={`text-xs font-medium ${metCount === totalCount ? "text-emerald-400" : "text-neutral-500"}`}>
                        {metCount}/{totalCount} met
                      </span>
                    </div>
                    <div className="bg-neutral-800/30 rounded-md p-3">
                      {activeQuest.successCriteria.map((c, i) => (
                        <CriterionRow
                          key={i}
                          criterion={c}
                          isMet={criteriaResults[i]}
                          isManualMet={c.manual ? activeQuest.manualCriteriaMet.includes(c.description) : false}
                          onToggleManual={() => c.manual && toggleManualCriterion(c.description)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Decision Points */}
                  {activeQuest.decisionPoints.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-neutral-500 uppercase mb-2">
                        Decision Points
                      </h4>
                      <div className="space-y-3">
                        {activeQuest.decisionPoints.map((dp) => (
                          <DecisionPointCard
                            key={dp.id}
                            dp={dp}
                            onDecide={(choiceIndex) => makeDecision(dp.id, choiceIndex)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Obstacles */}
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 uppercase mb-2">
                      Obstacles ({activeQuest.obstacles.filter((o) => o.status === "active").length} active)
                    </h4>
                    <div className="space-y-2">
                      {activeQuest.obstacles.map((obs) => (
                        <div
                          key={obs.id}
                          className={`flex items-start gap-3 rounded-md p-3 ${
                            obs.status === "active"
                              ? "bg-red-950/30 border border-red-900/40"
                              : "bg-neutral-800/30 border border-neutral-800"
                          }`}
                        >
                          <span className={`text-sm mt-0.5 ${obs.status === "active" ? "text-red-400" : "text-emerald-400"}`}>
                            {obs.status === "active" ? "●" : "✓"}
                          </span>
                          <div className="flex-1">
                            <div className="text-sm font-medium text-neutral-200">{obs.name}</div>
                            <p className="text-xs text-neutral-400 mt-0.5">{obs.description}</p>
                          </div>
                          {obs.status === "active" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-xs h-7 flex-shrink-0"
                              onClick={() => resolveObstacle(obs.id)}
                            >
                              Mark Resolved
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quest Actions */}
                  <div className="flex items-center gap-3 pt-2 border-t border-neutral-800">
                    {allCriteriaMet() ? (
                      <Button
                        className="bg-emerald-700 hover:bg-emerald-600 text-white"
                        onClick={completeQuest}
                      >
                        Complete Quest
                      </Button>
                    ) : (
                      <span className="text-xs text-neutral-500">
                        Meet all success criteria to complete this quest
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      className="text-neutral-500 hover:text-red-400 ml-auto text-xs"
                      onClick={abandonQuest}
                    >
                      Abandon Quest
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {(activeQuest || recommended.length > 0) && <Separator className="bg-neutral-800" />}

          {/* Recommended for You */}
          {recommended.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
                Recommended for You
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommended.map((sq) => (
                  <RecommendedQuestCard
                    key={sq.template.id}
                    scored={sq}
                    hasActiveQuest={hasActiveQuest}
                    onStart={() => startQuest(sq.template.id)}
                    onAlreadyDone={() => setRetroactiveTarget(sq.template)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Browse All Eligible */}
          {browseAll.length > 0 && (
            <>
              <Separator className="bg-neutral-800" />
              <CollapsibleSection title="Browse All Quests" count={browseAll.length} defaultOpen={recommended.length === 0}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {browseAll.map((template) => (
                    <BrowseQuestCard
                      key={template.id}
                      template={template}
                      hasActiveQuest={hasActiveQuest}
                      onStart={() => startQuest(template.id)}
                      onAlreadyDone={() => setRetroactiveTarget(template)}
                    />
                  ))}
                </div>
              </CollapsibleSection>
            </>
          )}

          {/* Locked Quests */}
          {locked.length > 0 && (
            <>
              <Separator className="bg-neutral-800" />
              <CollapsibleSection title="Locked Quests" count={locked.length}>
                <div className="space-y-2">
                  {locked.map((template) => (
                    <LockedQuestCard key={template.id} template={template} onAlreadyDone={() => setRetroactiveTarget(template)} />
                  ))}
                </div>
              </CollapsibleSection>
            </>
          )}

          {/* Completed Quests */}
          {completedQuests.length > 0 && (
            <>
              <Separator className="bg-neutral-800" />
              <CollapsibleSection title="Completed Quests" count={completedQuests.length} defaultOpen>
                <div className="space-y-2">
                  {completedQuests.map((quest) => (
                    <Card
                      key={quest.id}
                      className="bg-neutral-900/50 border-neutral-800"
                    >
                      <CardContent className="py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={quest.status === "completed" ? "text-emerald-400" : "text-red-400"}>
                              {quest.status === "completed" ? "✓" : "✗"}
                            </span>
                            <span className="text-sm text-neutral-300">{quest.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {quest.retroactiveNote !== undefined && (
                              <Badge className="bg-neutral-800 text-neutral-500 border-neutral-700 text-xs">
                                Retroactive
                              </Badge>
                            )}
                            <Badge className={
                              quest.status === "completed"
                                ? "bg-emerald-900/50 text-emerald-300 border-emerald-700"
                                : "bg-red-900/50 text-red-300 border-red-700"
                            }>
                              {quest.status === "completed" ? "Completed" : "Abandoned"}
                            </Badge>
                          </div>
                        </div>
                        {quest.retroactiveNote && (
                          <p className="text-xs text-neutral-500 mt-1 ml-6">{quest.retroactiveNote}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CollapsibleSection>
            </>
          )}
        </div>
      </div>

      {/* Retroactive completion dialog */}
      <RetroactiveCompleteDialog
        open={retroactiveTarget !== null}
        onOpenChange={(open) => { if (!open) setRetroactiveTarget(null); }}
        template={retroactiveTarget}
        onConfirm={(note) => {
          if (retroactiveTarget) {
            retroactiveCompleteQuest(retroactiveTarget.id, note);
            setRetroactiveTarget(null);
          }
        }}
      />
    </div>
  );
}
