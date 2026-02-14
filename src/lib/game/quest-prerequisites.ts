// Compound prerequisite evaluator for quest templates.
// Supports recursive AND/OR expressions, quest completion checks,
// metric thresholds, and player stat checks.

export type Prerequisite =
  | { type: "quest"; questTemplateId: string }
  | { type: "metric"; metricKey: string; operator: "gte" | "lte" | "gt" | "lt"; value: number }
  | { type: "stat"; statName: string; minValue: number }
  | { type: "and"; conditions: Prerequisite[] }
  | { type: "or"; conditions: Prerequisite[] };

export interface PrereqContext {
  completedQuestTemplateIds: Set<string>;
  playerStats: Record<string, number>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  company: Record<string, any>;
}

/** Evaluate a single prerequisite node (recursive for and/or). */
export function evaluatePrerequisite(
  prereq: Prerequisite,
  ctx: PrereqContext
): boolean {
  switch (prereq.type) {
    case "quest":
      return ctx.completedQuestTemplateIds.has(prereq.questTemplateId);

    case "stat":
      return (ctx.playerStats[prereq.statName] ?? 0) >= prereq.minValue;

    case "metric": {
      const value = ctx.company[prereq.metricKey];
      if (typeof value !== "number") return false;
      switch (prereq.operator) {
        case "gte": return value >= prereq.value;
        case "lte": return value <= prereq.value;
        case "gt":  return value > prereq.value;
        case "lt":  return value < prereq.value;
      }
      return false;
    }

    case "and":
      return prereq.conditions.every((c) => evaluatePrerequisite(c, ctx));

    case "or":
      return prereq.conditions.some((c) => evaluatePrerequisite(c, ctx));
  }
}

/** Check if ALL prerequisites in the array are met. Empty array = always met. */
export function allPrerequisitesMet(
  prerequisites: Prerequisite[],
  ctx: PrereqContext
): boolean {
  return prerequisites.every((p) => evaluatePrerequisite(p, ctx));
}

/** Get a human-readable description of an unmet prerequisite. */
export function describePrerequisite(prereq: Prerequisite): string {
  switch (prereq.type) {
    case "quest":
      return `Complete quest: ${prereq.questTemplateId.replace(/_/g, " ")}`;
    case "stat":
      return `${prereq.statName} ≥ ${prereq.minValue}`;
    case "metric": {
      const ops = { gte: "≥", lte: "≤", gt: ">", lt: "<" };
      return `${prereq.metricKey} ${ops[prereq.operator]} ${prereq.value}`;
    }
    case "and":
      return prereq.conditions.map(describePrerequisite).join(" AND ");
    case "or":
      return prereq.conditions.map(describePrerequisite).join(" OR ");
  }
}
