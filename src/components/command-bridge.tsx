"use client";

import React from "react";
import { useGame } from "@/lib/game/context";
import { getLevel, getLevelTitle } from "@/types/game";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

function MetricCard({ label, value, trend }: { label: string; value: string; trend?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-neutral-500 uppercase tracking-wide">{label}</span>
      <span className="text-lg font-semibold text-neutral-100">{value}</span>
      {trend && (
        <span
          className={`text-xs ${
            trend.startsWith("+") || trend === "up"
              ? "text-emerald-400"
              : trend.startsWith("-") || trend === "down"
              ? "text-red-400"
              : "text-neutral-500"
          }`}
        >
          {trend}
        </span>
      )}
    </div>
  );
}

function exitGoalLabel(goalType: string | null): string {
  switch (goalType) {
    case "ipo": return "IPO";
    case "acquisition": return "Acquisition";
    case "profitability": return "Profitability";
    case "revenue_milestone": return "Revenue Target";
    default: return "Exit";
  }
}

export function CommandBridge({ onNavigate }: { onNavigate: (view: string) => void }) {
  const { state, getRecommendedQuests } = useGame();
  const { company, activeQuest, completedQuests, player, events } = state;

  return (
    <div className="h-full flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-neutral-800 bg-neutral-900/50 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold">{company.name}</h2>
          <Badge variant="outline" className="text-neutral-400 border-neutral-700">
            {company.stage.replace("_", " ")}
          </Badge>
          {activeQuest && (
            <Badge className="bg-amber-900/50 text-amber-300 border-amber-700">
              Quest: {activeQuest.name}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm text-neutral-400">
          {company.runway !== null && (
            <span
              className={
                company.runway < 6
                  ? "text-red-400 font-semibold"
                  : company.runway < 12
                  ? "text-amber-400"
                  : "text-emerald-400"
              }
            >
              {company.runway.toFixed(0)}mo runway
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-12 gap-6 max-w-7xl mx-auto">
          {/* Journey Map — data-driven from quest history + recommendations */}
          <div className="col-span-8">
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-neutral-300">Journey Map</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const recommended = getRecommendedQuests();
                  const completed = completedQuests.filter((q) => q.status === "completed");
                  // Show at most 3 completed quests to keep map readable
                  const recentCompleted = completed.slice(-3);
                  const futureQuests = recommended.slice(0, 3);

                  return (
                    <div className="flex items-center gap-2 py-6 px-4 overflow-x-auto">
                      {/* Start */}
                      <div className="flex flex-col items-center gap-1 flex-shrink-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold">
                          S
                        </div>
                        <span className="text-xs text-neutral-500">Start</span>
                      </div>

                      {/* Completed Quests */}
                      {recentCompleted.map((q) => (
                        <React.Fragment key={q.id}>
                          <div className="flex-1 min-w-4 h-0.5 bg-emerald-600" />
                          <div className="flex flex-col items-center gap-1 flex-shrink-0">
                            <div className="w-8 h-8 rounded-full bg-emerald-800 border border-emerald-600 flex items-center justify-center text-xs text-emerald-300">
                              ✓
                            </div>
                            <span className="text-xs text-emerald-500 max-w-20 text-center leading-tight truncate">
                              {q.name}
                            </span>
                          </div>
                        </React.Fragment>
                      ))}

                      {/* Connector to active or future */}
                      <div className={`flex-1 min-w-4 h-0.5 ${completed.length > 0 ? "bg-emerald-600" : "bg-neutral-700"}`} />

                      {/* Active Quest */}
                      {activeQuest ? (
                        <>
                          <div className="flex flex-col items-center gap-1 flex-shrink-0">
                            <div className="w-10 h-10 rounded-full bg-amber-600 flex items-center justify-center text-xs font-bold animate-pulse ring-2 ring-amber-400/50">
                              Q
                            </div>
                            <span className="text-xs text-neutral-300 max-w-20 text-center leading-tight">
                              {activeQuest.name}
                            </span>
                          </div>
                          <div className="flex-1 min-w-4 h-0.5 bg-neutral-700 border-dashed border-t border-neutral-600" />
                        </>
                      ) : null}

                      {/* Future recommended quests (branching paths) */}
                      {futureQuests.length > 0 ? (
                        <div className="flex flex-col gap-3 flex-shrink-0">
                          {futureQuests.map((sq, i) => (
                            <div key={sq.template.id} className="flex items-center gap-2">
                              <div className="w-6 h-0.5 bg-neutral-700 border-dashed border-t border-neutral-600" />
                              <div className="flex items-center gap-1.5">
                                <div className="w-6 h-6 rounded-full bg-neutral-800 border border-neutral-600 flex items-center justify-center text-xs text-neutral-500">
                                  {i + 1}
                                </div>
                                <span className="text-xs text-neutral-500 max-w-24 leading-tight truncate">
                                  {sq.template.name}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1 flex-shrink-0">
                          <div className="w-6 h-6 rounded-full bg-neutral-800 border border-neutral-600 flex items-center justify-center text-xs text-neutral-500">
                            ?
                          </div>
                          <span className="text-xs text-neutral-600">Next</span>
                        </div>
                      )}

                      {/* Connector to exit goal */}
                      <div className="flex-1 min-w-4 h-0.5 bg-neutral-800" />

                      {/* Exit Goal */}
                      <div className="flex flex-col items-center gap-1 flex-shrink-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-900 border border-indigo-700 flex items-center justify-center text-xs text-indigo-300 font-bold">
                          ★
                        </div>
                        <span className="text-xs text-indigo-400 max-w-20 text-center leading-tight">
                          {exitGoalLabel(company.exitGoalType)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Active Quest Detail */}
            {activeQuest && (
              <Card className="bg-neutral-900 border-neutral-800 mt-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base text-neutral-300">
                      Active Quest: {activeQuest.name}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-amber-700 text-amber-400">
                        {"⭐".repeat(activeQuest.difficulty)}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-xs h-7"
                        onClick={() => onNavigate("quests")}
                      >
                        View Quest →
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-neutral-400">{activeQuest.goal}</p>

                  {/* Success Criteria Summary */}
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 uppercase mb-2">
                      Win Conditions
                    </h4>
                    <div className="space-y-1">
                      {activeQuest.successCriteria.map((c, i) => {
                        let met = false;
                        if (c.manual) {
                          met = activeQuest.manualCriteriaMet.includes(c.description);
                        } else if (c.metricKey && c.threshold !== undefined && c.operator) {
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          const val = (company as any)[c.metricKey];
                          if (typeof val === "number") {
                            met = c.operator === "gte" ? val >= c.threshold
                              : c.operator === "lte" ? val <= c.threshold
                              : c.operator === "gt" ? val > c.threshold
                              : c.operator === "lt" ? val < c.threshold
                              : false;
                          }
                        }
                        return (
                          <div key={i} className="flex items-center gap-2 text-xs">
                            <span className={met ? "text-emerald-400" : "text-neutral-600"}>
                              {met ? "✓" : "○"}
                            </span>
                            <span className={met ? "text-neutral-300" : "text-neutral-500"}>
                              {c.description}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pending Decisions Count */}
                  {activeQuest.decisionPoints.filter((d) => d.status === "pending").length > 0 && (
                    <div className="bg-amber-950/30 border border-amber-900/50 rounded-md p-3 flex items-center justify-between">
                      <div>
                        <span className="text-amber-300 text-sm font-medium">
                          {activeQuest.decisionPoints.filter((d) => d.status === "pending").length} decision{activeQuest.decisionPoints.filter((d) => d.status === "pending").length > 1 ? "s" : ""} pending
                        </span>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {activeQuest.decisionPoints.filter((d) => d.status === "pending").map((d) => d.title).join(", ")}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-amber-700 text-amber-300 hover:bg-amber-900/50"
                        onClick={() => onNavigate("quests")}
                      >
                        Make Decisions
                      </Button>
                    </div>
                  )}

                  {/* Active Obstacles Count */}
                  {activeQuest.obstacles.filter((o) => o.status === "active").length > 0 && (
                    <div className="bg-red-950/20 border border-red-900/40 rounded-md p-3">
                      <span className="text-red-400 text-sm font-medium">
                        {activeQuest.obstacles.filter((o) => o.status === "active").length} active obstacle{activeQuest.obstacles.filter((o) => o.status === "active").length > 1 ? "s" : ""}
                      </span>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {activeQuest.obstacles.filter((o) => o.status === "active").map((o) => o.name).join(", ")}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* No Quest — CTA to start one */}
            {!activeQuest && (
              <Card className="bg-neutral-900 border-neutral-800 mt-4">
                <CardContent className="py-6 text-center">
                  <p className="text-sm text-neutral-400 mb-3">No active quest. Choose your next challenge!</p>
                  <Button
                    className="bg-indigo-700 hover:bg-indigo-600 text-white"
                    onClick={() => onNavigate("quests")}
                  >
                    Browse Quests
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Talk to Guide CTA */}
            <div className="mt-4">
              <Button
                className="w-full bg-indigo-700 hover:bg-indigo-600 text-white"
                onClick={() => onNavigate("guide")}
              >
                Talk to Guide
              </Button>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="col-span-4 space-y-4">
            {/* Key Metrics */}
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-neutral-400">Key Metrics</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {company.arr !== null && (
                  <MetricCard label="ARR" value={formatCurrency(company.arr)} />
                )}
                {company.mrr !== null && (
                  <MetricCard label="MRR" value={formatCurrency(company.mrr)} />
                )}
                {company.burnRate !== null && (
                  <MetricCard label="Burn" value={`${formatCurrency(company.burnRate)}/mo`} />
                )}
                {company.runway !== null && (
                  <MetricCard
                    label="Runway"
                    value={`${company.runway.toFixed(0)} months`}
                    trend={company.runway < 6 ? "Critical" : company.runway < 12 ? "Watch" : undefined}
                  />
                )}
                {company.headcount !== null && (
                  <MetricCard label="Team" value={String(company.headcount)} />
                )}
                {company.totalCustomers !== null && (
                  <MetricCard label="Customers" value={String(company.totalCustomers)} />
                )}
                {company.churnRate !== null && (
                  <MetricCard label="Churn" value={`${company.churnRate}%`} />
                )}
                {company.npsScore !== null && (
                  <MetricCard label="NPS" value={String(company.npsScore)} />
                )}
              </CardContent>
            </Card>

            {/* Player Stats */}
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-neutral-400">
                  {player.name} — Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(
                  [
                    ["Technical Vision", player.stats.technicalVision],
                    ["Sales Mastery", player.stats.salesMastery],
                    ["Financial Acumen", player.stats.financialAcumen],
                    ["Leadership", player.stats.leadership],
                    ["Fundraising", player.stats.fundraising],
                    ["Product Sense", player.stats.productSense],
                  ] as [string, number][]
                ).map(([name, xp]) => {
                  const level = getLevel(xp);
                  const title = getLevelTitle(xp);
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-neutral-400">{name}</span>
                        <span className="text-neutral-500">
                          Lv.{level} {title}
                        </span>
                      </div>
                      <Progress value={Math.min((xp / 325) * 100, 100)} className="h-1.5" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Activity Feed */}
            <Card className="bg-neutral-900 border-neutral-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-neutral-400">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="py-2 border-b border-neutral-800 last:border-0"
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium text-neutral-300">
                          {event.title}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500">{event.description}</p>
                      <span className="text-xs text-neutral-600">
                        {new Date(event.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
