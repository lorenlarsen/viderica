"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useGame } from "@/lib/game/context";
import { EXPECTED_TABS } from "@/lib/google-sheets/constants";

type Step = "instructions" | "validate" | "syncing" | "done";

interface ValidationResult {
  valid: boolean;
  accessGranted: boolean;
  error: string | null;
  serviceAccountEmail: string;
  foundTabs: string[];
  missingTabs: string[];
  spreadsheetId: string;
}

export function SheetsSetupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, setState, setSheetId } = useGame();

  const [step, setStep] = useState<Step>("instructions");
  const [sheetUrl, setSheetUrl] = useState(state.sheetId ?? "");
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [syncWarnings, setSyncWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleValidate() {
    if (!sheetUrl.trim()) return;
    setValidating(true);
    setError(null);
    setValidation(null);

    try {
      const res = await fetch("/api/sheets/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadsheetId: sheetUrl }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }));
        setError(body.error ?? `HTTP ${res.status}`);
        setValidating(false);
        return;
      }

      const result: ValidationResult = await res.json();
      setValidation(result);

      if (result.accessGranted) {
        setStep("validate");
      } else {
        setError(result.error ?? "Cannot access this spreadsheet.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setValidating(false);
    }
  }

  async function handleSaveAndSync() {
    if (!validation) return;
    setStep("syncing");
    setError(null);

    // Call sync API directly with the known spreadsheet ID
    // (can't rely on syncFromSheet() since setSheetId is async via setState)
    try {
      const apiRes = await fetch("/api/sheets/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadsheetId: validation.spreadsheetId }),
      });

      if (!apiRes.ok) {
        const body = await apiRes.json().catch(() => ({ error: "Sync failed" }));
        setError(body.error ?? "Sync failed");
        setStep("validate");
        return;
      }

      const { data, warnings } = await apiRes.json();

      // Persist sheet ID to database so it survives page reloads
      await fetch("/api/company/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ googleSheetsId: validation.spreadsheetId }),
      });

      // Apply synced data + save sheet ID to local state
      setState((prev) => ({
        ...prev,
        sheetId: validation.spreadsheetId,
        lastSheetSync: new Date().toISOString(),
        company: { ...prev.company, ...data },
      }));

      setSyncWarnings(warnings ?? []);
      setStep("done");
    } catch (err) {
      setError((err as Error).message);
      setStep("validate");
    }
  }

  function copyEmail() {
    const email = validation?.serviceAccountEmail;
    if (email) {
      navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function reset() {
    setStep("instructions");
    setValidation(null);
    setError(null);
    setSyncWarnings([]);
    setCopied(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="bg-neutral-900 border-neutral-800 text-neutral-100 max-w-lg">
        <DialogHeader>
          <DialogTitle>Connect Google Sheet</DialogTitle>
        </DialogHeader>

        {step === "instructions" && (
          <div className="space-y-4">
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                Connect a Google Sheet to automatically import your company data.
              </p>

              <div className="bg-neutral-800/50 rounded-lg p-4 space-y-3">
                <h4 className="text-xs font-semibold text-neutral-500 uppercase">Setup Steps</h4>
                <ol className="text-sm text-neutral-400 space-y-2 list-decimal list-inside">
                  <li>Create a Google Sheet with these tabs: <span className="text-neutral-300">Company Info, Metrics, Funding, Products, ICPs, Team, Market</span></li>
                  <li>Share the sheet with the service account email (paste your URL below to see the email)</li>
                  <li>Paste the sheet URL or ID below and validate</li>
                </ol>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-neutral-500">Google Sheet URL or ID</label>
                <div className="flex gap-2">
                  <Input
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="bg-neutral-800 border-neutral-700 text-sm flex-1"
                  />
                  <Button
                    onClick={handleValidate}
                    disabled={validating || !sheetUrl.trim()}
                    className="bg-indigo-700 hover:bg-indigo-600 text-white whitespace-nowrap"
                  >
                    {validating ? "Checking..." : "Validate"}
                  </Button>
                </div>
              </div>

              {error && (
                <div className="bg-red-900/30 border border-red-800 rounded-md p-3">
                  <p className="text-sm text-red-300">{error}</p>
                  {validation?.serviceAccountEmail && (
                    <div className="mt-2">
                      <p className="text-xs text-neutral-400 mb-1">Share your sheet with this email:</p>
                      <div className="flex items-center gap-2">
                        <code className="text-xs text-neutral-200 bg-neutral-800 px-2 py-1 rounded flex-1 truncate">
                          {validation.serviceAccountEmail}
                        </code>
                        <Button size="sm" variant="outline" className="border-neutral-700 text-xs h-7" onClick={copyEmail}>
                          {copied ? "Copied!" : "Copy"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {step === "validate" && validation && (
          <div className="space-y-4">
            <div className="bg-emerald-900/20 border border-emerald-800/50 rounded-md p-3">
              <p className="text-sm text-emerald-300">Sheet access confirmed!</p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-neutral-400 mb-1">Share your sheet with:</p>
              <div className="flex items-center gap-2">
                <code className="text-xs text-neutral-200 bg-neutral-800 px-2 py-1 rounded flex-1 truncate">
                  {validation.serviceAccountEmail}
                </code>
                <Button size="sm" variant="outline" className="border-neutral-700 text-xs h-7" onClick={copyEmail}>
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-neutral-500 uppercase">Tabs Found</h4>
              <div className="flex flex-wrap gap-1.5">
                {EXPECTED_TABS.map((tab) => {
                  const found = validation.foundTabs.includes(tab);
                  return (
                    <Badge
                      key={tab}
                      variant="outline"
                      className={found
                        ? "border-emerald-700 text-emerald-400 text-xs"
                        : "border-neutral-700 text-neutral-500 text-xs"
                      }
                    >
                      {found ? "✓" : "✗"} {tab}
                    </Badge>
                  );
                })}
              </div>
              {validation.missingTabs.length > 0 && (
                <p className="text-xs text-neutral-500">
                  Missing tabs are optional — data from found tabs will be imported.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="border-neutral-700" onClick={() => setStep("instructions")}>
                Back
              </Button>
              <Button
                className="bg-indigo-700 hover:bg-indigo-600 text-white flex-1"
                onClick={handleSaveAndSync}
              >
                Save & Sync Now
              </Button>
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}
          </div>
        )}

        {step === "syncing" && (
          <div className="py-8 text-center space-y-3">
            <div className="text-2xl animate-spin inline-block">⟳</div>
            <p className="text-sm text-neutral-300">Syncing data from Google Sheet...</p>
            <p className="text-xs text-neutral-500">Reading all tabs and parsing company data</p>
          </div>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center py-4">
            <div className="text-3xl">✓</div>
            <p className="text-sm text-neutral-300">Sheet connected and data synced!</p>
            {syncWarnings.length > 0 && (
              <div className="bg-amber-900/20 border border-amber-800/50 rounded-md p-3 text-left">
                <h4 className="text-xs font-semibold text-amber-400 mb-1">Warnings</h4>
                <ul className="text-xs text-neutral-400 space-y-1">
                  {syncWarnings.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-neutral-500">
              Use the &quot;Re-sync&quot; button on the Company Profile to pull fresh data anytime.
            </p>
            <Button
              className="bg-indigo-700 hover:bg-indigo-600 text-white"
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
