"use client";

import { useGame } from "@/lib/game/context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

const EVENT_ICONS: Record<string, string> = {
  data_upload: "📊",
  decision: "⚖️",
  milestone_reached: "🏆",
  quest_started: "⚔️",
  quest_completed: "✅",
  quest_failed: "❌",
  obstacle_surfaced: "🚧",
  obstacle_resolved: "🔓",
  stat_change: "📈",
  manual_override: "✏️",
  scenario_created: "🔀",
  player_joined: "👤",
  sync_session: "🤝",
  guide_insight: "💡",
};

const EVENT_COLORS: Record<string, string> = {
  data_upload: "border-blue-800/50",
  quest_started: "border-amber-800/50",
  quest_completed: "border-emerald-800/50",
  quest_failed: "border-red-800/50",
  obstacle_surfaced: "border-red-800/50",
  obstacle_resolved: "border-emerald-800/50",
  milestone_reached: "border-amber-800/50",
  decision: "border-indigo-800/50",
};

export function Timeline() {
  const { state } = useGame();
  const { events } = state;

  return (
    <div className="h-full flex flex-col">
      <header className="border-b border-neutral-800 bg-neutral-900/50 px-6 py-3">
        <h2 className="text-lg font-semibold">Timeline</h2>
      </header>

      <ScrollArea className="flex-1 px-6 py-6">
        <div className="max-w-2xl mx-auto">
          {events.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-neutral-500">No events yet. Upload data or start a quest to begin.</p>
            </div>
          ) : (
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-5 top-0 bottom-0 w-px bg-neutral-800" />

              {events.map((event) => (
                <div key={event.id} className="relative flex gap-4 mb-4">
                  {/* Icon */}
                  <div className="relative z-10 flex-shrink-0 w-10 h-10 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-sm">
                    {EVENT_ICONS[event.type] ?? "●"}
                  </div>

                  {/* Content */}
                  <div
                    className={`flex-1 bg-neutral-900 border ${
                      EVENT_COLORS[event.type] ?? "border-neutral-800"
                    } rounded-lg p-3`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-neutral-200">
                        {event.title}
                      </span>
                      <Badge variant="outline" className="text-xs text-neutral-500 border-neutral-700">
                        {event.type.replace("_", " ")}
                      </Badge>
                    </div>
                    {event.description && (
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        {event.description}
                      </p>
                    )}
                    <span className="text-xs text-neutral-600 mt-1 block">
                      {new Date(event.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
