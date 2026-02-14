"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGame } from "@/lib/game/context";
import { parseFinancialUpload, parseMetricsUpload, calculateDeltas, detectObstacles, calculateStatChanges, type MetricSnapshot } from "@/lib/game/state-engine";
import Papa from "papaparse";

type UploadStep = "select_type" | "upload" | "preview" | "applied";

export function DataUploadDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, setState } = useGame();
  const [step, setStep] = useState<UploadStep>("select_type");
  const [uploadType, setUploadType] = useState<"financial" | "metrics" | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, string | number>[]>([]);
  const [previewSnapshot, setPreviewSnapshot] = useState<Partial<MetricSnapshot>>({});
  const [fileName, setFileName] = useState("");

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFileName(file.name);

      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          const data = results.data as Record<string, string | number>[];
          setParsedData(data);

          const snapshot =
            uploadType === "financial"
              ? parseFinancialUpload(data)
              : parseMetricsUpload(data);
          setPreviewSnapshot(snapshot);
          setStep("preview");
        },
      });
    },
    [uploadType]
  );

  const applyData = useCallback(() => {
    // Build previous snapshot from current state
    const prev: MetricSnapshot = {
      arr: state.company.arr,
      mrr: state.company.mrr,
      burnRate: state.company.burnRate,
      cashBalance: null,
      runwayMonths: state.company.runway,
      headcount: state.company.headcount,
      totalCustomers: state.company.totalCustomers,
      newCustomers: null,
      churnedCustomers: null,
      churnRate: state.company.churnRate,
      npsScore: state.company.npsScore,
      pipelineValue: state.company.pipelineValue,
      deploymentFrequency: null,
      marketPosition: state.company.marketPosition,
      brandReputation: state.company.brandReputation,
      morale: state.company.morale,
      productVelocity: null,
    };

    // Merge preview into current state
    const updatedCompany = { ...state.company };
    if (previewSnapshot.arr !== undefined && previewSnapshot.arr !== null) updatedCompany.arr = previewSnapshot.arr;
    if (previewSnapshot.mrr !== undefined && previewSnapshot.mrr !== null) updatedCompany.mrr = previewSnapshot.mrr;
    if (previewSnapshot.burnRate !== undefined && previewSnapshot.burnRate !== null) updatedCompany.burnRate = previewSnapshot.burnRate;
    if (previewSnapshot.runwayMonths !== undefined && previewSnapshot.runwayMonths !== null) updatedCompany.runway = previewSnapshot.runwayMonths;
    if (previewSnapshot.headcount !== undefined && previewSnapshot.headcount !== null) updatedCompany.headcount = previewSnapshot.headcount;
    if (previewSnapshot.totalCustomers !== undefined && previewSnapshot.totalCustomers !== null) updatedCompany.totalCustomers = previewSnapshot.totalCustomers;
    if (previewSnapshot.churnRate !== undefined && previewSnapshot.churnRate !== null) updatedCompany.churnRate = previewSnapshot.churnRate;
    if (previewSnapshot.npsScore !== undefined && previewSnapshot.npsScore !== null) updatedCompany.npsScore = previewSnapshot.npsScore;
    if (previewSnapshot.pipelineValue !== undefined && previewSnapshot.pipelineValue !== null) updatedCompany.pipelineValue = previewSnapshot.pipelineValue;

    // Build new snapshot for delta calculation
    const curr: MetricSnapshot = {
      ...prev,
      arr: updatedCompany.arr,
      mrr: updatedCompany.mrr,
      burnRate: updatedCompany.burnRate,
      runwayMonths: updatedCompany.runway,
      headcount: updatedCompany.headcount,
      totalCustomers: updatedCompany.totalCustomers,
      churnRate: updatedCompany.churnRate,
      npsScore: updatedCompany.npsScore,
      pipelineValue: updatedCompany.pipelineValue,
    };

    const deltas = calculateDeltas(prev, curr);
    const obstacles = detectObstacles(prev, curr);
    const statChanges = calculateStatChanges(deltas);

    // Update recent changes
    updatedCompany.recentChanges = deltas.map((d) => ({
      metric: d.metric,
      previous: d.previous,
      current: d.current,
      direction: d.direction,
    }));

    // Add obstacles to active quest
    let updatedQuest = state.activeQuest;
    if (updatedQuest && obstacles.length > 0) {
      updatedQuest = {
        ...updatedQuest,
        obstacles: [
          ...updatedQuest.obstacles,
          ...obstacles.map((o, i) => ({
            id: `gen-obs-${Date.now()}-${i}`,
            name: o.name,
            description: o.description,
            status: "active" as const,
          })),
        ],
      };
    }

    // Apply stat changes to player
    const updatedStats = { ...state.player.stats };
    for (const change of statChanges) {
      const key = change.skill as keyof typeof updatedStats;
      if (key in updatedStats) {
        updatedStats[key] = Math.max(0, updatedStats[key] + change.xpChange);
      }
    }

    // Add event
    const newEvent = {
      id: `upload-${Date.now()}`,
      type: "data_upload",
      title: `${uploadType === "financial" ? "Financial" : "Metrics"} data uploaded`,
      description: deltas.length > 0
        ? deltas.map((d) => `${d.metric}: ${d.previous} → ${d.current}`).join(". ")
        : "No significant changes detected.",
      createdAt: new Date().toISOString(),
    };

    setState({
      ...state,
      company: updatedCompany,
      activeQuest: updatedQuest,
      player: { ...state.player, stats: updatedStats },
      events: [newEvent, ...state.events],
    });

    setStep("applied");
  }, [state, setState, previewSnapshot, uploadType]);

  const reset = () => {
    setStep("select_type");
    setUploadType(null);
    setParsedData([]);
    setPreviewSnapshot({});
    setFileName("");
  };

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
          <DialogTitle>Upload Data</DialogTitle>
        </DialogHeader>

        {step === "select_type" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-400">
              Upload your company data to update the game state.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setUploadType("financial");
                  setStep("upload");
                }}
                className="p-4 rounded-lg border border-neutral-700 hover:border-indigo-600 hover:bg-neutral-800 transition-colors text-left"
              >
                <div className="font-medium text-sm mb-1">Financial Model</div>
                <div className="text-xs text-neutral-500">
                  Monthly P&L, cash, burn rate
                </div>
              </button>
              <button
                onClick={() => {
                  setUploadType("metrics");
                  setStep("upload");
                }}
                className="p-4 rounded-lg border border-neutral-700 hover:border-indigo-600 hover:bg-neutral-800 transition-colors text-left"
              >
                <div className="font-medium text-sm mb-1">Key Metrics</div>
                <div className="text-xs text-neutral-500">
                  Weekly MRR, pipeline, churn, NPS
                </div>
              </button>
            </div>
          </div>
        )}

        {step === "upload" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-400">
              Upload a CSV file with your{" "}
              {uploadType === "financial" ? "monthly financial" : "weekly metrics"} data.
            </p>
            <div className="border-2 border-dashed border-neutral-700 rounded-lg p-8 text-center">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer text-sm text-neutral-400 hover:text-indigo-400 transition-colors"
              >
                Click to select a CSV file
              </label>
            </div>
            <Button variant="outline" size="sm" onClick={() => setStep("select_type")}>
              Back
            </Button>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-neutral-400">
                Preview: {fileName} ({parsedData.length} rows)
              </p>
              <Badge variant="outline" className="text-neutral-400 border-neutral-700">
                {uploadType}
              </Badge>
            </div>

            {/* Preview parsed values */}
            <div className="bg-neutral-800 rounded-lg p-4 space-y-2">
              <h4 className="text-xs font-semibold text-neutral-500 uppercase mb-2">
                Detected Values
              </h4>
              {Object.entries(previewSnapshot)
                .filter(([, v]) => v !== null && v !== undefined)
                .map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-400">{key}</span>
                    <span className="text-neutral-200 font-mono">
                      {typeof value === "number"
                        ? value > 1000
                          ? `$${value.toLocaleString()}`
                          : value.toFixed(1)
                        : String(value)}
                    </span>
                  </div>
                ))}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button
                className="bg-indigo-700 hover:bg-indigo-600 text-white flex-1"
                onClick={applyData}
              >
                Apply to Game State
              </Button>
            </div>
          </div>
        )}

        {step === "applied" && (
          <div className="space-y-4 text-center py-4">
            <div className="text-3xl">✓</div>
            <p className="text-sm text-neutral-300">Data applied successfully!</p>
            <p className="text-xs text-neutral-500">
              Your guide will incorporate the new data in your next conversation.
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
