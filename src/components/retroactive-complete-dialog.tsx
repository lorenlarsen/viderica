"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { QuestTemplate } from "@/lib/game/quest-templates";

export function RetroactiveCompleteDialog({
  open,
  onOpenChange,
  template,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: QuestTemplate | null;
  onConfirm: (note?: string) => void;
}) {
  const [note, setNote] = useState("");

  if (!template) return null;

  const statEntries = Object.entries(template.statsAffected);

  function handleConfirm() {
    onConfirm(note.trim() || undefined);
    setNote("");
  }

  function handleClose(open: boolean) {
    if (!open) setNote("");
    onOpenChange(open);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-neutral-900 border-neutral-800 text-neutral-100 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-neutral-100">Mark as Completed</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Quest info */}
          <div>
            <h3 className="text-sm font-medium text-neutral-200">{template.name}</h3>
            <p className="text-xs text-neutral-400 mt-1">{template.goal}</p>
          </div>

          {/* Note */}
          <div>
            <label className="text-xs text-neutral-500 block mb-1">
              Note (optional) — what did you accomplish?
            </label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Raised $11.6M seed led by Sequoia, closed March 2025"
              className="bg-neutral-800 border-neutral-700 text-neutral-200 placeholder:text-neutral-600 text-sm resize-none h-20"
            />
          </div>

          {/* Stat rewards preview */}
          {statEntries.length > 0 && (
            <div>
              <span className="text-xs text-neutral-500">Stats you'll earn:</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {statEntries.map(([stat, direction]) => (
                  <span
                    key={stat}
                    className={`text-xs px-2 py-0.5 rounded ${
                      direction === "increase"
                        ? "bg-emerald-950/50 text-emerald-400"
                        : "bg-red-950/50 text-red-400"
                    }`}
                  >
                    {direction === "increase" ? "↑" : "↓"} {stat.replace(/([A-Z])/g, " $1").trim()} +10
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              className="text-neutral-400"
              onClick={() => handleClose(false)}
            >
              Cancel
            </Button>
            <Button
              className="bg-emerald-700 hover:bg-emerald-600 text-white"
              onClick={handleConfirm}
            >
              Mark as Completed
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
