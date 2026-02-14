"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { GameProvider, DEMO_GAME_STATE, useGame, type GameState, type PlayerSession } from "@/lib/game/context";
import { CommandBridge } from "./command-bridge";
import { GuideChamber } from "./guide-chamber";
import { QuestBoard } from "./quest-board";
import { CompanyProfile } from "./company-profile";
import { Timeline } from "./timeline";
import { TeamRoster } from "./team-roster";
import { cn } from "@/lib/utils";

type View = "bridge" | "guide" | "quests" | "company" | "team" | "timeline";

const NAV_ITEMS: { id: View; label: string; icon: string }[] = [
  { id: "bridge", label: "Command Bridge", icon: "🏠" },
  { id: "guide", label: "Guide Chamber", icon: "💬" },
  { id: "quests", label: "Quest Board", icon: "⚔️" },
  { id: "company", label: "Company", icon: "📊" },
  { id: "team", label: "Team", icon: "👥" },
  { id: "timeline", label: "Timeline", icon: "📜" },
];

function CompanyBadge() {
  const { state } = useGame();
  const companyName = state.company.name;

  if (!companyName) return null;

  // Generate initials from company name (up to 2 chars)
  const initials = companyName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-8 rounded-md bg-teal-600/20 border border-teal-600/30 flex items-center justify-center">
        <span className="text-xs font-bold text-teal-400">{initials}</span>
      </div>
      <span className="text-sm font-medium text-neutral-300 truncate max-w-[140px]">
        {companyName}
      </span>
    </div>
  );
}

function GameShellInner() {
  const [activeView, setActiveView] = useState<View>("bridge");
  const { state, syncFromSheet, loadQuestState } = useGame();
  const didAutoSync = useRef(false);

  // Auto-sync sheet + load quest state on mount
  useEffect(() => {
    if (didAutoSync.current) return;
    didAutoSync.current = true;

    // Auto-sync Google Sheet if connected
    if (state.sheetId) {
      syncFromSheet().catch(() => {});
    }

    // Load persisted quest state from DB
    loadQuestState().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex h-screen bg-neutral-950 text-neutral-100">
      {/* Sidebar Navigation */}
      <nav className="w-56 border-r border-neutral-800 bg-neutral-900 flex flex-col">
        <div className="p-4 border-b border-neutral-800">
          <Image
            src="/viderica-logo.jpeg"
            alt="Viderica"
            width={140}
            height={112}
            className="opacity-90"
          />
        </div>
        <div className="flex-1 py-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors",
                activeView === item.id
                  ? "bg-neutral-800 text-white"
                  : "text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200"
              )}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
        <div className="p-4 border-t border-neutral-800 flex items-center justify-between">
          <span className="text-xs text-neutral-500">v0.1.0 MVP</span>
          <form action="/auth/signout" method="POST">
            <button
              type="submit"
              className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      </nav>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar with company badge */}
        <header className="h-12 border-b border-neutral-800 bg-neutral-900/50 flex items-center justify-end px-4 shrink-0">
          <CompanyBadge />
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-hidden">
          {activeView === "bridge" && <CommandBridge onNavigate={(v) => setActiveView(v as View)} />}
          {activeView === "guide" && <GuideChamber />}
          {activeView === "quests" && <QuestBoard />}
          {activeView === "company" && <CompanyProfile />}
          {activeView === "team" && <TeamRoster />}
          {activeView === "timeline" && <Timeline />}
        </main>
      </div>
    </div>
  );
}

export function GameShell({ initialState, session }: { initialState?: GameState; session?: PlayerSession | null }) {
  return (
    <GameProvider initialState={initialState ?? DEMO_GAME_STATE} session={session ?? null}>
      <GameShellInner />
    </GameProvider>
  );
}
