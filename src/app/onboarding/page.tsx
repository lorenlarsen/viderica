"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STAGES = [
  { value: "pre_seed", label: "Pre-Seed" },
  { value: "seed", label: "Seed" },
  { value: "series_a", label: "Series A" },
  { value: "series_b", label: "Series B" },
  { value: "growth", label: "Growth" },
  { value: "late_stage", label: "Late Stage" },
];

const EXIT_GOALS = [
  { value: "ipo", label: "IPO" },
  { value: "acquisition", label: "Acquisition" },
  { value: "profitability", label: "Profitability" },
  { value: "revenue_milestone", label: "Revenue Milestone" },
  { value: "custom", label: "Custom" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [stage, setStage] = useState("");
  const [exitGoalType, setExitGoalType] = useState("");
  const [exitGoalValue, setExitGoalValue] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !stage || !exitGoalType) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          industry: industry.trim() || undefined,
          stage,
          exitGoalType,
          exitGoalValue: exitGoalValue.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }));
        setError(body.error ?? "Failed to create company");
        setSubmitting(false);
        return;
      }

      // Success — navigate to the main app
      router.push("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-neutral-100">
            Welcome to Viderica
          </h1>
          <p className="text-sm text-neutral-400 mt-2">
            Set up your company to get started.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="companyName" className="text-neutral-300">
              Company Name *
            </Label>
            <Input
              id="companyName"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Corp"
              className="bg-neutral-900 border-neutral-700 text-neutral-100"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="industry" className="text-neutral-300">
              Industry
            </Label>
            <Input
              id="industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="B2B SaaS, Fintech, Healthcare, etc."
              className="bg-neutral-900 border-neutral-700 text-neutral-100"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-neutral-300">Company Stage *</Label>
            <Select value={stage} onValueChange={setStage} required>
              <SelectTrigger className="bg-neutral-900 border-neutral-700 text-neutral-100">
                <SelectValue placeholder="Select stage" />
              </SelectTrigger>
              <SelectContent className="bg-neutral-900 border-neutral-700">
                {STAGES.map((s) => (
                  <SelectItem
                    key={s.value}
                    value={s.value}
                    className="text-neutral-100"
                  >
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-neutral-300">Exit Goal *</Label>
            <Select value={exitGoalType} onValueChange={setExitGoalType} required>
              <SelectTrigger className="bg-neutral-900 border-neutral-700 text-neutral-100">
                <SelectValue placeholder="What's your endgame?" />
              </SelectTrigger>
              <SelectContent className="bg-neutral-900 border-neutral-700">
                {EXIT_GOALS.map((g) => (
                  <SelectItem
                    key={g.value}
                    value={g.value}
                    className="text-neutral-100"
                  >
                    {g.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exitGoalValue" className="text-neutral-300">
              Exit Goal Target
            </Label>
            <Input
              id="exitGoalValue"
              value={exitGoalValue}
              onChange={(e) => setExitGoalValue(e.target.value)}
              placeholder="$100M+ acquisition, IPO by 2028, etc."
              className="bg-neutral-900 border-neutral-700 text-neutral-100"
            />
          </div>

          {error && (
            <div className="bg-red-900/30 border border-red-800 rounded-md p-3">
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting || !companyName.trim() || !stage || !exitGoalType}
            className="w-full bg-indigo-700 hover:bg-indigo-600 text-white"
          >
            {submitting ? "Creating..." : "Create Company & Start"}
          </Button>
        </form>
      </div>
    </div>
  );
}
