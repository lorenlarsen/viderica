"use client";

import { useGame, type EditableMetric } from "@/lib/game/context";
import type { FundingRound, Product, ICP, KeyPerson } from "@/lib/ai/prompt-layers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { DataUploadDialog } from "./data-upload-dialog";
import { SheetsSetupDialog } from "./sheets-setup-dialog";
import { useState, useRef, useEffect } from "react";

// --- Utilities ---

function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

type MetricFormat = "currency" | "number" | "percent" | "months";

function formatValue(value: number, format: MetricFormat): string {
  switch (format) {
    case "currency": return formatCurrency(value);
    case "percent": return `${value}%`;
    case "months": return `${value.toFixed(1)} months`;
    case "number": return String(value);
  }
}

// --- Editable Text Field (click to edit) ---

function EditableField({
  label,
  value,
  onSave,
  placeholder,
  multiline,
}: {
  label: string;
  value: string | null;
  onSave: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
    }
  }, [editing]);

  function startEdit() {
    setDraft(value ?? "");
    setEditing(true);
  }

  function save() {
    onSave(draft);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !multiline) save();
    if (e.key === "Escape") setEditing(false);
  }

  return (
    <div className="py-2 border-b border-neutral-800 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <span className="text-sm text-neutral-400 flex-shrink-0 pt-0.5">{label}</span>
        {editing ? (
          <div className="flex-1 max-w-md">
            {multiline ? (
              <Textarea
                ref={ref as React.RefObject<HTMLTextAreaElement>}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={save}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="text-sm bg-neutral-800 border-neutral-700 min-h-[60px]"
              />
            ) : (
              <Input
                ref={ref as React.RefObject<HTMLInputElement>}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={save}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="h-7 text-sm bg-neutral-800 border-neutral-700"
              />
            )}
          </div>
        ) : (
          <button
            onClick={startEdit}
            className="text-sm text-right text-neutral-200 hover:text-indigo-400 transition-colors cursor-pointer max-w-md truncate"
          >
            {value || <span className="text-neutral-600 italic">{placeholder || "Click to add"}</span>}
          </button>
        )}
      </div>
    </div>
  );
}

// --- Editable Metric Row ---

interface MetricDef {
  key: EditableMetric;
  label: string;
  format: MetricFormat;
  color?: (v: number) => string;
}

function EditableMetricRow({
  metric, value, onSave,
}: {
  metric: MetricDef;
  value: number | null;
  onSave: (key: EditableMetric, value: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); }
  }, [editing]);

  function startEdit() { setDraft(value !== null ? String(value) : ""); setEditing(true); }
  function save() { const parsed = parseFloat(draft); if (!isNaN(parsed)) onSave(metric.key, parsed); setEditing(false); }
  function handleKeyDown(e: React.KeyboardEvent) { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }

  const colorClass = value !== null && metric.color ? metric.color(value) : "text-neutral-200";

  return (
    <div className="flex items-center justify-between py-2 border-b border-neutral-800 last:border-0 group">
      <span className="text-sm text-neutral-400">{metric.label}</span>
      {editing ? (
        <Input ref={inputRef} type="number" step="any" value={draft}
          onChange={(e) => setDraft(e.target.value)} onBlur={save} onKeyDown={handleKeyDown}
          className="w-32 h-7 text-sm text-right bg-neutral-800 border-neutral-700" />
      ) : (
        <button onClick={startEdit}
          className={`text-sm font-medium ${colorClass} hover:underline cursor-pointer group-hover:text-indigo-400 transition-colors`}>
          {value !== null ? formatValue(value, metric.format) : "—"}
        </button>
      )}
    </div>
  );
}

// --- Metric Definitions ---

const FINANCIAL_METRICS: MetricDef[] = [
  { key: "arr", label: "ARR", format: "currency" },
  { key: "mrr", label: "MRR", format: "currency" },
  { key: "cashBalance", label: "Cash Balance", format: "currency" },
  { key: "burnRate", label: "Avg Monthly Burn", format: "currency" },
  { key: "runway", label: "Runway (calc)", format: "months", color: (v) => (v < 6 ? "text-red-400" : v < 12 ? "text-amber-400" : "text-emerald-400") },
  { key: "arrPerEmployee", label: "ARR / Employee", format: "currency" },
  { key: "ltvCacRatio", label: "LTV/CAC Ratio", format: "number" },
];

const PIPELINE_METRICS: MetricDef[] = [
  { key: "pipelineValue", label: "Pipeline Value", format: "currency" },
  { key: "mqls", label: "MQLs", format: "number" },
  { key: "unqualifiedPipeline", label: "Unqualified Pipeline", format: "currency" },
];

const GROWTH_METRICS: MetricDef[] = [
  { key: "headcount", label: "Team Size", format: "number" },
  { key: "totalCustomers", label: "Customers", format: "number" },
  { key: "churnRate", label: "Churn Rate", format: "percent", color: (v) => (v > 5 ? "text-red-400" : "text-neutral-200") },
  { key: "npsScore", label: "NPS", format: "number", color: (v) => (v > 50 ? "text-emerald-400" : v < 20 ? "text-red-400" : "text-neutral-200") },
  { key: "gdr", label: "GDR", format: "percent" },
  { key: "ndr", label: "NDR", format: "percent", color: (v) => (v > 100 ? "text-emerald-400" : v < 90 ? "text-red-400" : "text-neutral-200") },
];

const GAME_METRICS: MetricDef[] = [
  { key: "marketPosition", label: "Market Position", format: "number" },
  { key: "brandReputation", label: "Brand Reputation", format: "number" },
  { key: "morale", label: "Engagement / Morale", format: "number", color: (v) => (v > 70 ? "text-emerald-400" : v < 40 ? "text-red-400" : "text-amber-400") },
];

function MetricSection({ title, metrics, company, onSave }: {
  title: string; metrics: MetricDef[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  company: Record<string, any>;
  onSave: (key: EditableMetric, value: number) => void;
}) {
  return (
    <Card className="bg-neutral-900 border-neutral-800">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-neutral-300">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {metrics.map((m) => (
          <EditableMetricRow key={m.key} metric={m} value={company[m.key] as number | null} onSave={onSave} />
        ))}
      </CardContent>
    </Card>
  );
}

// --- Inline Add Form for structured lists ---

function FundingRoundForm({ onAdd }: { onAdd: (round: FundingRound) => void }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [leadInvestor, setLeadInvestor] = useState("");
  const [otherInvestors, setOtherInvestors] = useState("");
  const [valuation, setValuation] = useState("");
  const [notes, setNotes] = useState("");

  function submit() {
    if (!round || !amount) return;
    onAdd({ round, amount: parseFloat(amount), date, leadInvestor, otherInvestors, valuation, notes });
    setOpen(false);
    setRound(""); setAmount(""); setDate(""); setLeadInvestor(""); setOtherInvestors(""); setValuation(""); setNotes("");
  }

  if (!open) {
    return <Button size="sm" variant="outline" className="border-neutral-700 text-neutral-400 text-xs" onClick={() => setOpen(true)}>+ Add Round</Button>;
  }

  return (
    <div className="bg-neutral-800/50 rounded-md p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-xs text-neutral-500">Round</Label><Input value={round} onChange={(e) => setRound(e.target.value)} placeholder="e.g. Seed" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Amount ($)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2000000" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Date</Label><Input value={date} onChange={(e) => setDate(e.target.value)} placeholder="2024-06" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Valuation</Label><Input value={valuation} onChange={(e) => setValuation(e.target.value)} placeholder="$10M pre-money" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Lead Investor</Label><Input value={leadInvestor} onChange={(e) => setLeadInvestor(e.target.value)} placeholder="Sequoia Capital" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Other Investors</Label><Input value={otherInvestors} onChange={(e) => setOtherInvestors(e.target.value)} placeholder="Y Combinator, SV Angel" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Notes</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="bg-indigo-700 hover:bg-indigo-600 text-white text-xs h-7" onClick={submit}>Add</Button>
        <Button size="sm" variant="ghost" className="text-neutral-400 text-xs h-7" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

function ProductForm({ onAdd }: { onAdd: (product: Product) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [businessModel, setBusinessModel] = useState("");
  const [pricing, setPricing] = useState("");
  const [status, setStatus] = useState("GA");

  function submit() {
    if (!name) return;
    onAdd({ name, description, businessModel, pricing, status });
    setOpen(false);
    setName(""); setDescription(""); setBusinessModel(""); setPricing(""); setStatus("GA");
  }

  if (!open) {
    return <Button size="sm" variant="outline" className="border-neutral-700 text-neutral-400 text-xs" onClick={() => setOpen(true)}>+ Add Product</Button>;
  }

  return (
    <div className="bg-neutral-800/50 rounded-md p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-xs text-neutral-500">Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Product name" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Status</Label><Input value={status} onChange={(e) => setStatus(e.target.value)} placeholder="GA, Beta, etc." className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Description</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it does" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Business Model</Label><Input value={businessModel} onChange={(e) => setBusinessModel(e.target.value)} placeholder="SaaS, usage-based, etc." className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Pricing</Label><Input value={pricing} onChange={(e) => setPricing(e.target.value)} placeholder="$99/mo, $499/mo" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="bg-indigo-700 hover:bg-indigo-600 text-white text-xs h-7" onClick={submit}>Add</Button>
        <Button size="sm" variant="ghost" className="text-neutral-400 text-xs h-7" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

function ICPForm({ onAdd }: { onAdd: (icp: ICP) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [averageDealSize, setAverageDealSize] = useState("");
  const [salesCycle, setSalesCycle] = useState("");
  const [painPoints, setPainPoints] = useState("");

  function submit() {
    if (!name) return;
    onAdd({ name, description, averageDealSize, salesCycle, painPoints });
    setOpen(false);
    setName(""); setDescription(""); setAverageDealSize(""); setSalesCycle(""); setPainPoints("");
  }

  if (!open) {
    return <Button size="sm" variant="outline" className="border-neutral-700 text-neutral-400 text-xs" onClick={() => setOpen(true)}>+ Add ICP</Button>;
  }

  return (
    <div className="bg-neutral-800/50 rounded-md p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Segment Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mid-market SaaS" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Description</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Who they are" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Avg Deal Size</Label><Input value={averageDealSize} onChange={(e) => setAverageDealSize(e.target.value)} placeholder="$25K ACV" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Sales Cycle</Label><Input value={salesCycle} onChange={(e) => setSalesCycle(e.target.value)} placeholder="30-60 days" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div className="col-span-2"><Label className="text-xs text-neutral-500">Pain Points</Label><Input value={painPoints} onChange={(e) => setPainPoints(e.target.value)} placeholder="What problems they have" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="bg-indigo-700 hover:bg-indigo-600 text-white text-xs h-7" onClick={submit}>Add</Button>
        <Button size="sm" variant="ghost" className="text-neutral-400 text-xs h-7" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

function TeamMemberForm({ onAdd }: { onAdd: (person: KeyPerson) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [background, setBackground] = useState("");

  function submit() {
    if (!name || !title) return;
    onAdd({ name, title, startDate, background });
    setOpen(false);
    setName(""); setTitle(""); setStartDate(""); setBackground("");
  }

  if (!open) {
    return <Button size="sm" variant="outline" className="border-neutral-700 text-neutral-400 text-xs" onClick={() => setOpen(true)}>+ Add Person</Button>;
  }

  return (
    <div className="bg-neutral-800/50 rounded-md p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-xs text-neutral-500">Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Smith" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VP Engineering" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Start Date</Label><Input value={startDate} onChange={(e) => setStartDate(e.target.value)} placeholder="2024-01" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
        <div><Label className="text-xs text-neutral-500">Background</Label><Input value={background} onChange={(e) => setBackground(e.target.value)} placeholder="Ex-Google, 10 yrs" className="h-7 text-sm bg-neutral-800 border-neutral-700" /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="bg-indigo-700 hover:bg-indigo-600 text-white text-xs h-7" onClick={submit}>Add</Button>
        <Button size="sm" variant="ghost" className="text-neutral-400 text-xs h-7" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

// --- Main Component ---

export function CompanyProfile() {
  const { state, session, setState, updateMetric, syncFromSheet } = useGame();
  const isAdmin = session?.isAdmin ?? false;
  const { company } = state;
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sheetsOpen, setSheetsOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Helper to update company fields
  function updateField(field: string, value: unknown) {
    setState((prev) => ({
      ...prev,
      company: { ...prev.company, [field]: value },
    }));
  }

  function addFundingRound(round: FundingRound) {
    const updated = [...company.fundingHistory, round];
    const total = updated.reduce((sum, r) => sum + r.amount, 0);
    setState((prev) => ({
      ...prev,
      company: { ...prev.company, fundingHistory: updated, totalRaised: total },
    }));
  }

  function removeFundingRound(index: number) {
    const updated = company.fundingHistory.filter((_, i) => i !== index);
    const total = updated.reduce((sum, r) => sum + r.amount, 0);
    setState((prev) => ({
      ...prev,
      company: { ...prev.company, fundingHistory: updated, totalRaised: total || null },
    }));
  }

  function addProduct(product: Product) {
    updateField("products", [...company.products, product]);
  }

  function removeProduct(index: number) {
    updateField("products", company.products.filter((_, i) => i !== index));
  }

  function addICP(icp: ICP) {
    updateField("icps", [...company.icps, icp]);
  }

  function removeICP(index: number) {
    updateField("icps", company.icps.filter((_, i) => i !== index));
  }

  function addTeamMember(person: KeyPerson) {
    updateField("keyTeam", [...company.keyTeam, person]);
  }

  function removeTeamMember(index: number) {
    updateField("keyTeam", company.keyTeam.filter((_, i) => i !== index));
  }

  async function handleResync() {
    setSyncing(true);
    setSyncResult(null);
    const result = await syncFromSheet();
    setSyncing(false);
    if (result.success) {
      setSyncResult({ ok: true, message: result.warnings.length > 0 ? `Synced with ${result.warnings.length} warning(s)` : "Synced!" });
    } else {
      setSyncResult({ ok: false, message: result.warnings[0] ?? "Sync failed" });
    }
    setTimeout(() => setSyncResult(null), 4000);
  }

  return (
    <div className="h-full flex flex-col">
      <header className="border-b border-neutral-800 bg-neutral-900/50 px-6 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Company Profile</h2>
          <p className="text-xs text-neutral-500">Click any value to edit · This context feeds the AI guide</p>
        </div>
        <div className="flex items-center gap-2">
          {state.sheetId ? (
            <div className="flex items-center gap-2">
              {syncResult && (
                <span className={`text-xs ${syncResult.ok ? "text-emerald-400" : "text-red-400"}`}>
                  {syncResult.message}
                </span>
              )}
              {state.lastSheetSync && !syncResult && (
                <span className="text-xs text-neutral-500">
                  Synced {new Date(state.lastSheetSync).toLocaleTimeString()}
                </span>
              )}
              {isAdmin && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-neutral-700 text-neutral-300 text-xs"
                    onClick={handleResync}
                    disabled={syncing}
                  >
                    {syncing ? "Syncing..." : "Re-sync"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-neutral-500 text-xs"
                    onClick={() => setSheetsOpen(true)}
                  >
                    Settings
                  </Button>
                </>
              )}
            </div>
          ) : isAdmin ? (
            <Button
              variant="outline"
              className="border-neutral-700 text-neutral-300"
              onClick={() => setSheetsOpen(true)}
            >
              Connect Google Sheet
            </Button>
          ) : null}
          {isAdmin && (
            <Button className="bg-indigo-700 hover:bg-indigo-600 text-white" onClick={() => setUploadOpen(true)}>
              Upload Data
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Company Overview */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base text-neutral-300">Company Overview</CardTitle>
                <Badge variant="outline" className="border-neutral-700 text-neutral-400">{company.stage.replace("_", " ")}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <EditableField label="Name" value={company.name} onSave={(v) => updateField("name", v)} />
              <EditableField label="Industry" value={company.industry} onSave={(v) => updateField("industry", v)} placeholder="e.g. AI/ML, Fintech, SaaS" />
              <EditableField label="Founded" value={company.founded} onSave={(v) => updateField("founded", v)} placeholder="e.g. 2023" />
              <EditableField label="Location" value={company.location} onSave={(v) => updateField("location", v)} placeholder="e.g. San Francisco, CA" />
              <EditableField label="Description" value={company.description} onSave={(v) => updateField("description", v)} placeholder="Elevator pitch — what does the company do?" multiline />
              <EditableField label="Exit Goal" value={company.exitGoalValue} onSave={(v) => updateField("exitGoalValue", v)} placeholder="e.g. $100M+ acquisition" />
            </CardContent>
          </Card>

          {/* Funding History */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base text-neutral-300">Funding History</CardTitle>
                {company.totalRaised && (
                  <span className="text-xs text-neutral-500">Total raised: {formatCurrency(company.totalRaised)}</span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {company.fundingHistory.length === 0 && (
                <p className="text-xs text-neutral-600 italic">No funding rounds added yet</p>
              )}
              {company.fundingHistory.map((round, i) => (
                <div key={i} className="bg-neutral-800/30 rounded-md p-3 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-neutral-200">{round.round}</span>
                      <span className="text-sm text-emerald-400">{formatCurrency(round.amount)}</span>
                      {round.date && <span className="text-xs text-neutral-500">{round.date}</span>}
                    </div>
                    <p className="text-xs text-neutral-400">
                      Led by {round.leadInvestor || "—"}
                      {round.otherInvestors && ` · ${round.otherInvestors}`}
                      {round.valuation && ` · ${round.valuation}`}
                    </p>
                    {round.notes && <p className="text-xs text-neutral-500 mt-0.5">{round.notes}</p>}
                  </div>
                  <Button size="sm" variant="ghost" className="text-neutral-600 hover:text-red-400 text-xs h-6" onClick={() => removeFundingRound(i)}>✕</Button>
                </div>
              ))}
              <FundingRoundForm onAdd={addFundingRound} />
            </CardContent>
          </Card>

          {/* Products */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-neutral-300">Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company.products.length === 0 && (
                <p className="text-xs text-neutral-600 italic">No products added yet</p>
              )}
              {company.products.map((product, i) => (
                <div key={i} className="bg-neutral-800/30 rounded-md p-3 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-neutral-200">{product.name}</span>
                      <Badge variant="outline" className="border-neutral-700 text-neutral-400 text-xs">{product.status}</Badge>
                    </div>
                    <p className="text-xs text-neutral-400">{product.description}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{product.businessModel} · {product.pricing}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="text-neutral-600 hover:text-red-400 text-xs h-6" onClick={() => removeProduct(i)}>✕</Button>
                </div>
              ))}
              <ProductForm onAdd={addProduct} />
            </CardContent>
          </Card>

          {/* ICPs */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-neutral-300">Ideal Customer Profiles</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company.icps.length === 0 && (
                <p className="text-xs text-neutral-600 italic">No ICPs defined yet</p>
              )}
              {company.icps.map((icp, i) => (
                <div key={i} className="bg-neutral-800/30 rounded-md p-3 flex items-start justify-between">
                  <div>
                    <span className="text-sm font-medium text-neutral-200">{icp.name}</span>
                    <p className="text-xs text-neutral-400 mt-0.5">{icp.description}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Deal: {icp.averageDealSize} · Cycle: {icp.salesCycle}</p>
                    {icp.painPoints && <p className="text-xs text-neutral-500">Pain: {icp.painPoints}</p>}
                  </div>
                  <Button size="sm" variant="ghost" className="text-neutral-600 hover:text-red-400 text-xs h-6" onClick={() => removeICP(i)}>✕</Button>
                </div>
              ))}
              <ICPForm onAdd={addICP} />
            </CardContent>
          </Card>

          {/* Key Team */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-neutral-300">Key Team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company.keyTeam.length === 0 && (
                <p className="text-xs text-neutral-600 italic">No team members added yet</p>
              )}
              {company.keyTeam.map((person, i) => (
                <div key={i} className="bg-neutral-800/30 rounded-md p-3 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-neutral-200">{person.name}</span>
                      <span className="text-xs text-neutral-400">{person.title}</span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">Since {person.startDate || "—"} · {person.background}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="text-neutral-600 hover:text-red-400 text-xs h-6" onClick={() => removeTeamMember(i)}>✕</Button>
                </div>
              ))}
              <TeamMemberForm onAdd={addTeamMember} />
            </CardContent>
          </Card>

          {/* Competitive Landscape */}
          <Card className="bg-neutral-900 border-neutral-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-neutral-300">Market & Competition</CardTitle>
            </CardHeader>
            <CardContent>
              <EditableField label="Competitors" value={company.competitors} onSave={(v) => updateField("competitors", v)} placeholder="Who do you compete with?" multiline />
              <EditableField label="Differentiators" value={company.differentiators} onSave={(v) => updateField("differentiators", v)} placeholder="What makes you different?" multiline />
              <EditableField label="Current Challenges" value={company.currentChallenges} onSave={(v) => updateField("currentChallenges", v)} placeholder="What keeps you up at night?" multiline />
            </CardContent>
          </Card>

          <Separator className="bg-neutral-800" />

          {/* Metrics */}
          <MetricSection title="Financial Metrics" metrics={FINANCIAL_METRICS} company={company} onSave={updateMetric} />
          <MetricSection title="Pipeline & Demand" metrics={PIPELINE_METRICS} company={company} onSave={updateMetric} />
          <MetricSection title="Growth Metrics" metrics={GROWTH_METRICS} company={company} onSave={updateMetric} />
          <MetricSection title="Game Stats" metrics={GAME_METRICS} company={company} onSave={updateMetric} />

          {/* Recent Changes */}
          {company.recentChanges.length > 0 && (
            <>
              <Separator className="bg-neutral-800" />
              <Card className="bg-neutral-900 border-neutral-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-neutral-300">Recent Changes</CardTitle>
                </CardHeader>
                <CardContent>
                  {company.recentChanges.map((change, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-neutral-800 last:border-0">
                      <span className="text-sm text-neutral-400">{change.metric}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-neutral-500">
                          {typeof change.previous === "number" && change.previous > 1000 ? formatCurrency(change.previous) : change.previous}
                        </span>
                        <span className="text-neutral-600">→</span>
                        <span className={`text-sm font-medium ${change.direction === "up" ? "text-emerald-400" : change.direction === "down" ? "text-red-400" : "text-neutral-300"}`}>
                          {typeof change.current === "number" && change.current > 1000 ? formatCurrency(change.current) : change.current}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      <DataUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <SheetsSetupDialog open={sheetsOpen} onOpenChange={setSheetsOpen} />
    </div>
  );
}
