// Game state engine: processes data, generates obstacles, updates stats (SPEC Section 4, 6, 7)

export interface MetricSnapshot {
  arr: number | null;
  mrr: number | null;
  burnRate: number | null;
  cashBalance: number | null;
  runwayMonths: number | null;
  headcount: number | null;
  totalCustomers: number | null;
  newCustomers: number | null;
  churnedCustomers: number | null;
  churnRate: number | null;
  npsScore: number | null;
  pipelineValue: number | null;
  deploymentFrequency: number | null;
  marketPosition: number | null;
  brandReputation: number | null;
  morale: number | null;
  productVelocity: number | null;
}

export interface MetricDelta {
  metric: string;
  previous: number;
  current: number;
  direction: "up" | "down" | "stable";
  percentChange: number;
}

export interface GeneratedObstacle {
  name: string;
  description: string;
  signal: string;
  currentValue: number;
  previousValue: number;
  domain: string | null;
}

// Calculate deltas between two metric snapshots
export function calculateDeltas(
  previous: MetricSnapshot,
  current: MetricSnapshot
): MetricDelta[] {
  const deltas: MetricDelta[] = [];
  const keys = Object.keys(current) as (keyof MetricSnapshot)[];

  for (const key of keys) {
    const prev = previous[key];
    const curr = current[key];
    if (prev === null || curr === null || typeof prev !== "number" || typeof curr !== "number") continue;
    if (prev === curr) continue;

    const percentChange = prev === 0 ? 100 : ((curr - prev) / Math.abs(prev)) * 100;
    deltas.push({
      metric: key,
      previous: prev,
      current: curr,
      direction: curr > prev ? "up" : curr < prev ? "down" : "stable",
      percentChange: Math.round(percentChange * 10) / 10,
    });
  }

  return deltas;
}

// Generate obstacles from data signals (SPEC Section 6 table)
export function detectObstacles(
  previous: MetricSnapshot,
  current: MetricSnapshot
): GeneratedObstacle[] {
  const obstacles: GeneratedObstacle[] = [];

  // Customer Exodus: churn > 2x previous
  if (
    current.churnRate !== null &&
    previous.churnRate !== null &&
    previous.churnRate > 0 &&
    current.churnRate >= previous.churnRate * 2
  ) {
    obstacles.push({
      name: "Customer Exodus",
      description:
        "Retention is collapsing. Your churn rate doubled since last period. Something changed — and your customers are voting with their feet.",
      signal: "customer_exodus",
      currentValue: current.churnRate,
      previousValue: previous.churnRate,
      domain: "product",
    });
  }

  // Cash Bleed: burn rate > 120% of previous (proxy for plan)
  if (
    current.burnRate !== null &&
    previous.burnRate !== null &&
    previous.burnRate > 0 &&
    current.burnRate >= previous.burnRate * 1.2
  ) {
    obstacles.push({
      name: "Cash Bleed",
      description:
        "Spending is outpacing the plan. Your burn rate jumped significantly. At this pace, your runway is shorter than you think.",
      signal: "cash_bleed",
      currentValue: current.burnRate,
      previousValue: previous.burnRate,
      domain: "finance",
    });
  }

  // Dry Pipeline: pipeline drops > 30%
  if (
    current.pipelineValue !== null &&
    previous.pipelineValue !== null &&
    previous.pipelineValue > 0
  ) {
    const drop =
      ((previous.pipelineValue - current.pipelineValue) / previous.pipelineValue) * 100;
    if (drop >= 30) {
      obstacles.push({
        name: "Dry Pipeline",
        description:
          "Your sales pipeline dropped significantly. You closed deals but didn't replenish the top of funnel. Future revenue is at risk.",
        signal: "dry_pipeline",
        currentValue: current.pipelineValue,
        previousValue: previous.pipelineValue,
        domain: "sales",
      });
    }
  }

  // Loyalty Crisis: NPS drops below 20
  if (
    current.npsScore !== null &&
    current.npsScore < 20 &&
    (previous.npsScore === null || previous.npsScore >= 20)
  ) {
    obstacles.push({
      name: "Loyalty Crisis",
      description:
        "Your NPS dropped below 20. Customers aren't just unhappy — they're actively warning others away. Word is spreading.",
      signal: "loyalty_crisis",
      currentValue: current.npsScore,
      previousValue: previous.npsScore ?? 0,
      domain: "product",
    });
  }

  // Growing Pains: headcount grows but velocity drops
  if (
    current.headcount !== null &&
    previous.headcount !== null &&
    current.deploymentFrequency !== null &&
    previous.deploymentFrequency !== null &&
    current.headcount > previous.headcount &&
    current.deploymentFrequency < previous.deploymentFrequency
  ) {
    obstacles.push({
      name: "Growing Pains",
      description:
        "More people, less output. Your team grew but your velocity dropped. Onboarding, coordination costs, or culture issues are dragging you down.",
      signal: "growing_pains",
      currentValue: current.deploymentFrequency,
      previousValue: previous.deploymentFrequency,
      domain: "engineering",
    });
  }

  // The Miss: revenue misses previous trajectory by > 20%
  if (
    current.mrr !== null &&
    previous.mrr !== null &&
    previous.mrr > 0
  ) {
    const expectedGrowth = previous.mrr * 1.05; // assume 5% expected growth
    const miss = ((expectedGrowth - current.mrr) / expectedGrowth) * 100;
    if (miss >= 20) {
      obstacles.push({
        name: "The Miss",
        description:
          "Revenue significantly underperformed expectations this period. The board will have questions. More importantly — what changed?",
        signal: "the_miss",
        currentValue: current.mrr,
        previousValue: previous.mrr,
        domain: "sales",
      });
    }
  }

  // The Clock: runway < 6 months
  if (current.runwayMonths !== null && current.runwayMonths < 6) {
    obstacles.push({
      name: "The Clock",
      description: `You have ${current.runwayMonths.toFixed(1)} months of runway. Time is running out. Every decision now must be evaluated through the lens of survival.`,
      signal: "the_clock",
      currentValue: current.runwayMonths,
      previousValue: previous.runwayMonths ?? 0,
      domain: "finance",
    });
  }

  return obstacles;
}

// Calculate stat XP changes from data deltas (SPEC Section 7)
export function calculateStatChanges(
  deltas: MetricDelta[]
): Array<{ skill: string; xpChange: number; reason: string }> {
  const changes: Array<{ skill: string; xpChange: number; reason: string }> = [];

  for (const delta of deltas) {
    // ARR/MRR growth > 10% MoM → Sales Mastery +1 (5 XP)
    if (
      (delta.metric === "arr" || delta.metric === "mrr") &&
      delta.direction === "up" &&
      delta.percentChange >= 10
    ) {
      changes.push({
        skill: "sales_mastery",
        xpChange: 5,
        reason: `${delta.metric.toUpperCase()} grew ${delta.percentChange}%`,
      });
    }

    // Burn decreases while ARR grows → Financial Acumen +2 (10 XP)
    if (delta.metric === "burnRate" && delta.direction === "down") {
      const arrDelta = deltas.find(
        (d) => (d.metric === "arr" || d.metric === "mrr") && d.direction === "up"
      );
      if (arrDelta) {
        changes.push({
          skill: "financial_acumen",
          xpChange: 10,
          reason: "Burn rate decreased while revenue grew",
        });
      }
    }

    // Churn decreases → Product Sense +1 (5 XP)
    if (
      delta.metric === "churnRate" &&
      delta.direction === "down" &&
      Math.abs(delta.percentChange) >= 10
    ) {
      changes.push({
        skill: "product_sense",
        xpChange: 5,
        reason: `Churn rate decreased ${Math.abs(delta.percentChange)}%`,
      });
    }

    // Deployment frequency increases → Technical Vision +1 (5 XP)
    if (
      delta.metric === "deploymentFrequency" &&
      delta.direction === "up" &&
      delta.percentChange >= 10
    ) {
      changes.push({
        skill: "technical_vision",
        xpChange: 5,
        reason: `Deployment frequency increased ${delta.percentChange}%`,
      });
    }

    // NPS increases significantly → Product Sense +1 (5 XP)
    if (
      delta.metric === "npsScore" &&
      delta.direction === "up" &&
      delta.current - delta.previous >= 5
    ) {
      changes.push({
        skill: "product_sense",
        xpChange: 5,
        reason: `NPS improved from ${delta.previous} to ${delta.current}`,
      });
    }
  }

  return changes;
}

// Parse uploaded financial data into a metric snapshot
export function parseFinancialUpload(
  data: Record<string, string | number>[]
): Partial<MetricSnapshot> {
  // Take the most recent row
  const latest = data[data.length - 1];
  if (!latest) return {};

  const num = (key: string): number | null => {
    const val = latest[key];
    if (val === undefined || val === null || val === "") return null;
    const n = typeof val === "number" ? val : parseFloat(String(val));
    return isNaN(n) ? null : n;
  };

  const revenue = num("revenue") ?? num("total_revenue");
  const recurringRevenue = num("recurring_revenue") ?? num("mrr");
  const expenses = num("total_expenses") ?? num("expenses");
  const cash = num("cash_balance") ?? num("cash");
  const headcount = num("headcount") ?? num("team_size");

  const mrr = recurringRevenue;
  const arr = mrr !== null ? mrr * 12 : null;
  const burnRate = expenses;
  const runwayMonths =
    cash !== null && burnRate !== null && burnRate > 0
      ? cash / burnRate
      : null;

  return {
    arr,
    mrr,
    burnRate,
    cashBalance: cash,
    runwayMonths,
    headcount: headcount !== null ? Math.round(headcount) : null,
    newCustomers: num("new_customers") !== null ? Math.round(num("new_customers")!) : null,
    churnedCustomers: num("churned_customers") !== null ? Math.round(num("churned_customers")!) : null,
    totalCustomers: num("total_customers") !== null ? Math.round(num("total_customers")!) : null,
  };
}

// Parse uploaded weekly metrics into a metric snapshot
export function parseMetricsUpload(
  data: Record<string, string | number>[]
): Partial<MetricSnapshot> {
  const latest = data[data.length - 1];
  if (!latest) return {};

  const num = (key: string): number | null => {
    const val = latest[key];
    if (val === undefined || val === null || val === "") return null;
    const n = typeof val === "number" ? val : parseFloat(String(val));
    return isNaN(n) ? null : n;
  };

  const mrr = num("mrr");
  const arr = mrr !== null ? mrr * 12 : (num("arr") ?? null);

  return {
    mrr,
    arr,
    pipelineValue: num("pipeline_value"),
    churnRate: num("churn_rate"),
    npsScore: num("nps_score") !== null ? Math.round(num("nps_score")!) : null,
    deploymentFrequency:
      num("deployment_frequency") !== null
        ? Math.round(num("deployment_frequency")!)
        : null,
    newCustomers: num("new_deals") !== null ? Math.round(num("new_deals")!) : null,
  };
}
