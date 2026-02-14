// Quest template library (SPEC Section 6)
// Tagged with domain, goal alignment, and stage range for recommendation engine.

import type { Prerequisite } from "./quest-prerequisites";

// --- Types ---

export type QuestDomain =
  | "fundraising"
  | "revenue"
  | "product"
  | "team"
  | "go_to_market"
  | "operations"
  | "profitability";

export type ExitGoalAlignment =
  | "ipo"
  | "acquisition"
  | "profitability"
  | "revenue_milestone"
  | "any";

export type CompanyStage = "pre_seed" | "seed" | "series_a" | "series_b" | "growth" | "late_stage";

export interface QuestTemplate {
  id: string;
  name: string;
  narrativeDescription: string;
  goal: string;
  successCriteria: Array<{
    description: string;
    metricKey?: string;
    threshold?: number;
    operator?: "gte" | "lte" | "gt" | "lt";
    manual?: boolean;
  }>;
  estimatedDurationWeeks: number;
  difficulty: number;
  obstacles: Array<{
    name: string;
    description: string;
    source: "narrative";
    domain?: string;
  }>;
  decisionPoints: Array<{
    title: string;
    description: string;
    choices: Array<{
      label: string;
      description: string;
      predictedImpacts: Record<string, "up" | "down" | "neutral">;
    }>;
  }>;
  prerequisites: Prerequisite[];
  statsAffected: Record<string, "increase" | "decrease">;
  // --- Recommendation metadata ---
  domain: QuestDomain;
  goalAlignment: ExitGoalAlignment[];
  stageRange: { min: CompanyStage; max: CompanyStage };
}

// --- Templates ---

export const QUEST_TEMPLATES: QuestTemplate[] = [
  // =============================
  // EXISTING TEMPLATES (5) — updated with metadata
  // =============================
  {
    id: "product_market_fit",
    name: "The Signal in the Noise",
    narrativeDescription:
      "Users are signing up, but are they staying? Are they telling their friends? Somewhere in the usage data, the retention curves, and the customer interviews is the signal that says 'this matters.' Find it.",
    goal: "Demonstrate repeatable product-market fit",
    domain: "product",
    goalAlignment: ["any"],
    stageRange: { min: "pre_seed", max: "series_a" },
    successCriteria: [
      {
        description: "Monthly churn below 5% for 3 consecutive months",
        metricKey: "churnRate",
        threshold: 5,
        operator: "lte",
      },
      {
        description: "NPS score above 40",
        metricKey: "npsScore",
        threshold: 40,
        operator: "gte",
      },
      {
        description: "At least one cohort with positive net revenue retention",
        manual: true,
      },
    ],
    estimatedDurationWeeks: 12,
    difficulty: 3,
    obstacles: [
      {
        name: "Feature Creep",
        description:
          "The team is building what's easy and interesting, not what customers actually need. The roadmap is a graveyard of half-finished features.",
        source: "narrative",
        domain: "product",
      },
      {
        name: "The Vocal Minority",
        description:
          "Your loudest customers are driving the roadmap, but they're not representative of your target market. You're optimizing for outliers.",
        source: "narrative",
        domain: "product",
      },
      {
        name: "Metric Mirage",
        description:
          "Vanity metrics look great — signups are up, page views are climbing. But retention is flat and paid conversion hasn't moved. The numbers are lying to you.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Focus vs. Breadth",
        description:
          "Your data shows two distinct user segments with different needs. Do you narrow focus to one persona or try to serve both?",
        choices: [
          {
            label: "Narrow to one persona",
            description:
              "Deep focus on the most promising segment. Risk losing the other. Faster path to PMF.",
            predictedImpacts: { productSense: "up", totalCustomers: "down", churnRate: "down" },
          },
          {
            label: "Serve both segments",
            description:
              "Broader market but split resources. Slower iteration. More customers but shallower fit.",
            predictedImpacts: { productSense: "neutral", totalCustomers: "up", churnRate: "neutral" },
          },
        ],
      },
      {
        title: "Pivot the Positioning",
        description:
          "Customers are using your product for something you didn't expect. This unexpected use case has better retention than your original vision. Follow the signal or stick to the plan?",
        choices: [
          {
            label: "Follow the unexpected use case",
            description: "Pivot positioning and product toward what's working. Abandon some original vision.",
            predictedImpacts: { productSense: "up", brandReputation: "neutral", morale: "neutral" },
          },
          {
            label: "Double down on original vision",
            description: "Stay the course. Invest more in making the original use case work. Higher conviction bet.",
            predictedImpacts: { productSense: "neutral", brandReputation: "up", morale: "up" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { productSense: "increase", marketPosition: "increase", brandReputation: "increase" },
  },
  {
    id: "series_a",
    name: "The Series A Crucible",
    narrativeDescription:
      "The pitch decks are polished, the data room is assembled, and the road stretches ahead — 40 investor meetings in 8 weeks. Each 'no' is a lesson. But you only need one 'yes' that matters.",
    goal: "Close a Series A round of $3M+",
    domain: "fundraising",
    goalAlignment: ["ipo", "acquisition"],
    stageRange: { min: "seed", max: "series_a" },
    successCriteria: [
      { description: "Term sheet signed", manual: true },
      { description: "New cash injection >= $3M", metricKey: "cashBalance", threshold: 3_000_000, operator: "gte" },
    ],
    estimatedDurationWeeks: 10,
    difficulty: 4,
    obstacles: [
      {
        name: "The Dry Pipeline",
        description: "Not enough investor meetings scheduled. The funnel is empty and time is ticking. You need warm introductions and a compelling narrative to fill your calendar.",
        source: "narrative",
        domain: "sales",
      },
      {
        name: "Due Diligence Deep Dive",
        description: "Investors found something concerning in the data room — customer concentration, a key metric inconsistency, or a legal question. The deal pauses while they dig.",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "Term Sheet Tug-of-War",
        description: "You have a term sheet, but the terms are aggressive — high liquidation preference, board control, or a lower valuation than expected. Do you negotiate hard or close fast?",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Valuation vs. Speed",
        description: "You have an offer below your target valuation, but closing quickly would let you get back to building. Hold out for a better number, or take what's on the table?",
        choices: [
          {
            label: "Accept lower valuation for faster close",
            description: "Close in 2 weeks. Get back to building. Accept a 20% lower valuation than target.",
            predictedImpacts: { runway: "up", burnRate: "neutral", fundraising: "neutral", morale: "up" },
          },
          {
            label: "Hold out for target valuation",
            description: "Keep pitching for 4-6 more weeks. Risk: other offers may expire. Reward: better dilution.",
            predictedImpacts: { runway: "neutral", burnRate: "neutral", fundraising: "up", morale: "down" },
          },
        ],
      },
      {
        title: "Strategic vs. Financial Investor",
        description: "Two term sheets: a strategic investor (industry expert, wants board seat, adds value but wants control) and a financial investor (hands-off, clean terms, less value-add).",
        choices: [
          {
            label: "Strategic investor",
            description: "Deep industry expertise and customer introductions. But they want a board seat and protective provisions.",
            predictedImpacts: { brandReputation: "up", marketPosition: "up", leadership: "down" },
          },
          {
            label: "Financial investor",
            description: "Clean terms, no board seat, full operational freedom. But less hands-on support.",
            predictedImpacts: { leadership: "up", brandReputation: "neutral", marketPosition: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "quest", questTemplateId: "product_market_fit" }],
    statsAffected: { runway: "increase", burnRate: "increase", fundraising: "increase", brandReputation: "increase" },
  },
  {
    id: "enterprise_customer",
    name: "The Whale Hunt",
    narrativeDescription:
      "There is a name on the pipeline that could change everything. A logo that would open doors. But enterprise sales is a different beast — procurement, security reviews, legal, and a buying committee with twelve opinions.",
    goal: "Close a contract with an enterprise customer at 5x+ current average ACV",
    domain: "revenue",
    goalAlignment: ["acquisition", "revenue_milestone"],
    stageRange: { min: "seed", max: "series_b" },
    successCriteria: [
      { description: "Signed enterprise contract", manual: true },
      { description: "Contract value at 5x or more of current average ACV", manual: true },
    ],
    estimatedDurationWeeks: 16,
    difficulty: 4,
    obstacles: [
      {
        name: "The Security Audit",
        description: "The enterprise prospect requires SOC2 compliance, a security questionnaire with 200 questions, and a penetration test. Your infrastructure was built for speed, not enterprise security.",
        source: "narrative",
        domain: "engineering",
      },
      {
        name: "The Champion Leaves",
        description: "Your internal advocate at the prospect — the person championing the deal — just changed roles. The new contact doesn't know you and isn't sure they need your product.",
        source: "narrative",
        domain: "sales",
      },
      {
        name: "Scope Creep",
        description: "The enterprise prospect wants custom features that don't exist. Building them would delay your roadmap by a quarter. Not building them might lose the deal.",
        source: "narrative",
        domain: "product",
      },
    ],
    decisionPoints: [
      {
        title: "Build Custom Features or Sell What You Have",
        description: "The prospect wants three features you don't have. Building them takes 8 weeks and delays your roadmap. But this deal is worth 5x your average.",
        choices: [
          {
            label: "Build the custom features",
            description: "Delay roadmap by 8 weeks. High chance of closing the deal. Risk: features may only benefit this one customer.",
            predictedImpacts: { productVelocity: "down", arr: "up", salesMastery: "up" },
          },
          {
            label: "Sell what you have",
            description: "No roadmap disruption. Lower close probability. But you maintain product focus and integrity.",
            predictedImpacts: { productVelocity: "neutral", productSense: "up", arr: "neutral" },
          },
          {
            label: "Offer a phased approach",
            description: "Sell current product now with a contractual commitment to build the features in Phase 2. Shared risk.",
            predictedImpacts: { productVelocity: "down", arr: "up", salesMastery: "up", productSense: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "quest", questTemplateId: "product_market_fit" }],
    statsAffected: { arr: "increase", salesMastery: "increase", brandReputation: "increase" },
  },
  {
    id: "million_arr",
    name: "The Million-Dollar Mark",
    narrativeDescription:
      "A million in recurring revenue is not just a number. It is proof. Proof that the market wants what you have built, that the engine works, that this is real.",
    goal: "Reach $1M in annual recurring revenue",
    domain: "revenue",
    goalAlignment: ["any"],
    stageRange: { min: "seed", max: "series_b" },
    successCriteria: [
      { description: "ARR reaches $1,000,000", metricKey: "arr", threshold: 1_000_000, operator: "gte" },
    ],
    estimatedDurationWeeks: 20,
    difficulty: 3,
    obstacles: [
      {
        name: "The Plateau",
        description: "Growth has stalled. New customer acquisition is steady but not accelerating. The easy customers have been won. The next cohort requires a different playbook.",
        source: "narrative",
        domain: "sales",
      },
      {
        name: "Pricing Pressure",
        description: "A competitor undercut your pricing. Two prospects chose them on price alone. Your team is debating whether to match, differentiate, or ignore it.",
        source: "narrative",
        domain: "marketing",
      },
      {
        name: "The Support Tax",
        description: "As customer count grows, support volume is overwhelming the team. Response times are slipping. Customers who loved you are starting to complain.",
        source: "narrative",
        domain: "operations",
      },
    ],
    decisionPoints: [
      {
        title: "Growth Strategy",
        description: "You're at $600K ARR and growth is slowing. Three paths to $1M:",
        choices: [
          {
            label: "Hire more salespeople",
            description: "Add 2 account executives. 3-month ramp time. Increases burn by $25K/month.",
            predictedImpacts: { burnRate: "up", arr: "up", headcount: "up", salesMastery: "up" },
          },
          {
            label: "Increase marketing spend",
            description: "Double the marketing budget to generate more inbound leads. Faster time-to-impact but less predictable.",
            predictedImpacts: { burnRate: "up", arr: "up", brandReputation: "up" },
          },
          {
            label: "Raise prices",
            description: "Increase pricing 30% for new customers. No additional burn. Risk: slower new customer acquisition.",
            predictedImpacts: { arr: "up", burnRate: "neutral", totalCustomers: "down" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { financialAcumen: "increase", salesMastery: "increase", marketPosition: "increase" },
  },
  {
    id: "hire_vp_engineering",
    name: "The Right Hand",
    narrativeDescription:
      "The codebase is growing. The team is growing faster. You need someone who can hold the architecture in their head, ship on time, and keep engineers happy while doing it. The wrong hire here sets you back six months.",
    goal: "Hire a VP Engineering and have them successfully onboarded",
    domain: "team",
    goalAlignment: ["any"],
    stageRange: { min: "seed", max: "growth" },
    successCriteria: [
      { description: "VP Engineering hired", manual: true },
      { description: "New hire has completed 30-day onboarding", manual: true },
    ],
    estimatedDurationWeeks: 12,
    difficulty: 3,
    obstacles: [
      {
        name: "Compensation Crunch",
        description: "Your top candidate wants $50K more than budget and 1% more equity. They're worth it, but it would set a precedent and strain the comp framework.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "Culture Clash",
        description: "The strongest technical candidate comes from a large company. They're used to process, hierarchy, and large teams. Your scrappy startup culture might not survive their management style.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "The Counter-Offer",
        description: "Your top candidate just got a counter-offer from their current employer — a promotion and a retention package. They're wavering.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Experience vs. Potential",
        description: "Two finalists: a VP from a big tech company with 15 years of experience but no startup background, and a senior engineer from a Series B startup who's never managed more than 8 people.",
        choices: [
          {
            label: "Hire for experience",
            description: "Big-company pedigree, proven at scale. But may struggle with ambiguity and pace of a startup.",
            predictedImpacts: { technicalVision: "up", leadership: "up", morale: "neutral", productVelocity: "neutral" },
          },
          {
            label: "Hire for potential",
            description: "Startup DNA, high energy, scrappy. But untested at managing a growing team. Higher risk, higher culture fit.",
            predictedImpacts: { technicalVision: "neutral", morale: "up", productVelocity: "up", leadership: "neutral" },
          },
        ],
      },
      {
        title: "Compensation Structure",
        description: "How do you structure the comp package?",
        choices: [
          {
            label: "Equity-heavy package",
            description: "Below-market salary, above-market equity. Aligns incentives but only attractive to true believers.",
            predictedImpacts: { burnRate: "neutral", leadership: "up" },
          },
          {
            label: "Cash-heavy package",
            description: "Market-rate salary, standard equity. More expensive monthly but attracts a wider candidate pool.",
            predictedImpacts: { burnRate: "up", leadership: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { technicalVision: "increase", leadership: "increase", productVelocity: "increase" },
  },

  // =============================
  // NEW TEMPLATES (13)
  // =============================
  {
    id: "first_ten_customers",
    name: "The First Ten",
    narrativeDescription:
      "Before scale, before product-market fit, before metrics matter — there are the first ten. These are the people who believed before there was proof. Finding them is part sales, part storytelling, part hustle.",
    goal: "Acquire your first 10 paying customers",
    domain: "revenue",
    goalAlignment: ["any"],
    stageRange: { min: "pre_seed", max: "seed" },
    successCriteria: [
      { description: "At least 10 total paying customers", metricKey: "totalCustomers", threshold: 10, operator: "gte" },
    ],
    estimatedDurationWeeks: 8,
    difficulty: 2,
    obstacles: [
      {
        name: "The Cold Start",
        description: "Nobody knows you exist. No inbound, no referrals, no brand. Every conversation starts from zero.",
        source: "narrative",
        domain: "sales",
      },
      {
        name: "Pricing Paralysis",
        description: "You have no market data on what to charge. Price too high and doors close. Price too low and you train customers that your product is not worth much.",
        source: "narrative",
        domain: "product",
      },
    ],
    decisionPoints: [
      {
        title: "Friends & Family or Cold Outbound",
        description: "Your first customers: do you tap your network for warm leads, or go cold to validate with strangers?",
        choices: [
          {
            label: "Tap the network",
            description: "Faster close rate, but biased feedback. They may buy because they like you, not your product.",
            predictedImpacts: { salesMastery: "up", productSense: "neutral" },
          },
          {
            label: "Go cold",
            description: "Harder and slower. But every yes is real validation. The feedback is honest.",
            predictedImpacts: { salesMastery: "up", productSense: "up" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { salesMastery: "increase", productSense: "increase" },
  },
  {
    id: "seed_round",
    name: "The Seed Pitch",
    narrativeDescription:
      "You have a vision, early traction, and a story worth telling. Now you need capital to make it real. Seed investors bet on people and potential — show them both.",
    goal: "Close a seed round of $500K+",
    domain: "fundraising",
    goalAlignment: ["ipo", "acquisition"],
    stageRange: { min: "pre_seed", max: "seed" },
    successCriteria: [
      { description: "Seed round closed", manual: true },
      { description: "Cash raised >= $500K", metricKey: "cashBalance", threshold: 500_000, operator: "gte" },
    ],
    estimatedDurationWeeks: 8,
    difficulty: 2,
    obstacles: [
      {
        name: "The Chicken-and-Egg",
        description: "Investors want traction before they invest, but you need investment to get traction. The circular logic of early-stage fundraising.",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "SAFE vs. Priced Round",
        description: "Some investors want a priced round with a valuation. Others prefer SAFEs. Your lawyer says one thing, your advisor says another.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Raise the Minimum or Go Big",
        description: "You could close $500K now from angels, or spend 4 more weeks trying to land an institutional lead for $1.5M.",
        choices: [
          {
            label: "Close the angel round now",
            description: "Fast close. Less dilution negotiation. But smaller war chest and no institutional signaling.",
            predictedImpacts: { runway: "up", fundraising: "neutral", morale: "up" },
          },
          {
            label: "Hold out for institutional lead",
            description: "More money, better signal, but 4 more weeks of fundraising uncertainty.",
            predictedImpacts: { runway: "neutral", fundraising: "up", brandReputation: "up" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { fundraising: "increase", financialAcumen: "increase" },
  },
  {
    id: "bootstrap_profitability",
    name: "The Self-Sustaining Engine",
    narrativeDescription:
      "Not every company needs to raise. Revenue that exceeds costs is the most powerful form of funding — it comes with no dilution, no board seats, and no one else's timeline. Build the machine that feeds itself.",
    goal: "Reach profitability with positive net income for 3 consecutive months",
    domain: "profitability",
    goalAlignment: ["profitability"],
    stageRange: { min: "pre_seed", max: "series_a" },
    successCriteria: [
      { description: "Monthly revenue exceeds monthly burn", manual: true },
      { description: "Positive net income for 3 consecutive months", manual: true },
    ],
    estimatedDurationWeeks: 16,
    difficulty: 3,
    obstacles: [
      {
        name: "The Growth Temptation",
        description: "An opportunity to triple revenue appears — but it requires hiring 3 people and doubling marketing spend. Profitability slips by 6 months.",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "The Founder's Salary",
        description: "You've been paying yourself below market for a year. The team is getting raises. At what point does the founder's sacrifice become unsustainable?",
        source: "narrative",
        domain: "people",
      },
    ],
    decisionPoints: [
      {
        title: "Hire or Automate",
        description: "Customer support volume is growing. You could hire a support person ($5K/month) or invest 3 weeks building self-serve tooling that reduces tickets 60%.",
        choices: [
          {
            label: "Hire the support person",
            description: "Immediate relief. Better customer experience. But adds to monthly burn permanently.",
            predictedImpacts: { burnRate: "up", headcount: "up", morale: "up" },
          },
          {
            label: "Build self-serve tooling",
            description: "3 weeks of engineering time. Delays product work. But permanently reduces support load without adding headcount.",
            predictedImpacts: { productVelocity: "down", technicalVision: "up", burnRate: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [],
    statsAffected: { financialAcumen: "increase", productSense: "increase" },
  },
  {
    id: "build_sales_engine",
    name: "The Revenue Machine",
    narrativeDescription:
      "You've been selling on founder energy and personal relationships. That doesn't scale. It's time to build a repeatable sales process — one that works when you're not in the room.",
    goal: "Build a repeatable sales process with consistent pipeline generation",
    domain: "go_to_market",
    goalAlignment: ["revenue_milestone", "acquisition"],
    stageRange: { min: "seed", max: "series_b" },
    successCriteria: [
      { description: "Pipeline value exceeds 3x monthly target", metricKey: "pipelineValue", threshold: 0, operator: "gt" },
      { description: "Documented sales playbook completed", manual: true },
      { description: "At least one non-founder rep closing deals", manual: true },
    ],
    estimatedDurationWeeks: 12,
    difficulty: 3,
    obstacles: [
      {
        name: "The Founder Dependency",
        description: "Every deal still needs the CEO on the call. Reps can generate interest but can't close without you. The bottleneck is you.",
        source: "narrative",
        domain: "sales",
      },
      {
        name: "CRM Chaos",
        description: "Pipeline data is scattered across spreadsheets, Slack messages, and someone's memory. You can't forecast because you can't see the pipeline.",
        source: "narrative",
        domain: "operations",
      },
    ],
    decisionPoints: [
      {
        title: "Inside Sales or Field Sales",
        description: "Your ACV suggests both could work. Inside sales is cheaper and faster to build. Field sales closes larger deals but costs 3x per rep.",
        choices: [
          {
            label: "Build inside sales team",
            description: "Lower cost per rep. Higher volume. Faster ramp. Works for <$50K ACV.",
            predictedImpacts: { salesMastery: "up", burnRate: "up", arr: "up" },
          },
          {
            label: "Build field sales team",
            description: "Higher cost, longer ramp, but 3-5x larger deal sizes. Personal relationships matter in enterprise.",
            predictedImpacts: { salesMastery: "up", burnRate: "up", brandReputation: "up" },
          },
        ],
      },
    ],
    prerequisites: [
      {
        type: "or",
        conditions: [
          { type: "quest", questTemplateId: "product_market_fit" },
          { type: "metric", metricKey: "arr", operator: "gte", value: 200_000 },
        ],
      },
    ],
    statsAffected: { salesMastery: "increase", financialAcumen: "increase" },
  },
  {
    id: "reduce_churn",
    name: "The Leaky Bucket",
    narrativeDescription:
      "Every month, customers are walking out the back door faster than new ones come in the front. You can't outrun churn. Fix the bucket before you pour more water in.",
    goal: "Reduce monthly churn rate below 3%",
    domain: "product",
    goalAlignment: ["any"],
    stageRange: { min: "seed", max: "series_b" },
    successCriteria: [
      { description: "Monthly churn rate below 3%", metricKey: "churnRate", threshold: 3, operator: "lt" },
      { description: "Completed churn analysis and exit interviews", manual: true },
    ],
    estimatedDurationWeeks: 10,
    difficulty: 3,
    obstacles: [
      {
        name: "The Silent Churner",
        description: "Most customers leave without telling you why. By the time you notice, they've been gone for weeks. You're fighting ghosts.",
        source: "narrative",
        domain: "product",
      },
      {
        name: "Competitor Poaching",
        description: "A competitor is actively targeting your customers with aggressive switch-over discounts. Three accounts churned to them this month.",
        source: "narrative",
        domain: "sales",
      },
    ],
    decisionPoints: [
      {
        title: "Invest in Retention or Acquisition",
        description: "Limited engineering resources. Do you build retention features (health scores, onboarding revamp, proactive outreach) or new features to attract more customers?",
        choices: [
          {
            label: "Focus on retention",
            description: "Fix the leaks first. Lower churn means every new customer adds more lifetime value.",
            predictedImpacts: { productSense: "up", churnRate: "down", arr: "neutral" },
          },
          {
            label: "Focus on acquisition features",
            description: "Outgrow the churn. New features attract more customers than you're losing.",
            predictedImpacts: { productSense: "neutral", totalCustomers: "up", arr: "up" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "metric", metricKey: "churnRate", operator: "gt", value: 5 }],
    statsAffected: { productSense: "increase", financialAcumen: "increase" },
  },
  {
    id: "launch_new_market",
    name: "The New Frontier",
    narrativeDescription:
      "You've conquered your beachhead. But the real prize is the adjacent market — bigger, messier, and full of incumbents who don't see you coming. Expanding is a bet that your playbook translates.",
    goal: "Successfully expand into a new market segment or geography",
    domain: "go_to_market",
    goalAlignment: ["acquisition", "ipo"],
    stageRange: { min: "series_a", max: "growth" },
    successCriteria: [
      { description: "First 5 customers acquired in new segment/geography", manual: true },
      { description: "New market contributes to pipeline", metricKey: "pipelineValue", threshold: 0, operator: "gt" },
    ],
    estimatedDurationWeeks: 16,
    difficulty: 4,
    obstacles: [
      {
        name: "The Localization Trap",
        description: "The new market has different requirements, regulations, or cultural expectations. Your product needs more adaptation than you thought.",
        source: "narrative",
        domain: "product",
      },
      {
        name: "Brand Zero",
        description: "In your core market you have reputation and referrals. Here, you're unknown. Every deal starts from scratch.",
        source: "narrative",
        domain: "marketing",
      },
      {
        name: "Resource Cannibalization",
        description: "The new market initiative is pulling resources from your core business. Core growth is slowing as attention shifts.",
        source: "narrative",
        domain: "operations",
      },
    ],
    decisionPoints: [
      {
        title: "Build Local or Scale Remote",
        description: "The new market is in a different timezone/region. Do you open a local office or run it from HQ?",
        choices: [
          {
            label: "Open a local office",
            description: "Better market understanding and customer proximity. But doubles operational complexity and adds $20K/month.",
            predictedImpacts: { burnRate: "up", marketPosition: "up", brandReputation: "up" },
          },
          {
            label: "Run remote from HQ",
            description: "Lower cost, simpler operations. But slower market response and harder to build local relationships.",
            predictedImpacts: { burnRate: "neutral", marketPosition: "neutral", salesMastery: "up" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "quest", questTemplateId: "product_market_fit" }],
    statsAffected: { marketPosition: "increase", salesMastery: "increase", brandReputation: "increase" },
  },
  {
    id: "channel_partnership",
    name: "The Force Multiplier",
    narrativeDescription:
      "What if someone else sold your product for you? Channel partnerships promise leverage — your product distributed through someone else's relationships. But partnerships are fragile, and misaligned incentives kill them fast.",
    goal: "Establish a revenue-generating channel partnership",
    domain: "go_to_market",
    goalAlignment: ["any"],
    stageRange: { min: "seed", max: "growth" },
    successCriteria: [
      { description: "Partnership agreement signed", manual: true },
      { description: "First 3 partner-sourced deals closed", manual: true },
    ],
    estimatedDurationWeeks: 14,
    difficulty: 3,
    obstacles: [
      {
        name: "The Integration Tax",
        description: "The partner wants deep product integration — SSO, API connections, co-branded UI. Your engineering team is already stretched thin.",
        source: "narrative",
        domain: "engineering",
      },
      {
        name: "Channel Conflict",
        description: "Your partner is selling to the same accounts your direct sales team is working. Deals are colliding and reps are frustrated.",
        source: "narrative",
        domain: "sales",
      },
    ],
    decisionPoints: [
      {
        title: "Revenue Share Model",
        description: "The partner wants 30% of revenue for deals they source. Your margins are already thin.",
        choices: [
          {
            label: "Accept 30% rev share",
            description: "Expensive but motivates the partner. If volume is high enough, the math works despite lower margins.",
            predictedImpacts: { salesMastery: "up", financialAcumen: "neutral", arr: "up" },
          },
          {
            label: "Counter with 15% + marketing support",
            description: "Lower rev share plus co-marketing budget. Less partner motivation but better unit economics.",
            predictedImpacts: { financialAcumen: "up", brandReputation: "up", arr: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "metric", metricKey: "totalCustomers", operator: "gte", value: 20 }],
    statsAffected: { salesMastery: "increase", brandReputation: "increase" },
  },
  {
    id: "build_engineering_culture",
    name: "The Talent Magnet",
    narrativeDescription:
      "The best engineers don't join companies — they join cultures. Shipping velocity, technical excellence, developer experience, and a mission worth their talent. Build the engineering culture that attracts the people who will build the future.",
    goal: "Build an engineering culture that attracts and retains top talent",
    domain: "team",
    goalAlignment: ["any"],
    stageRange: { min: "seed", max: "series_b" },
    successCriteria: [
      { description: "Engineering team NPS/satisfaction survey completed", manual: true },
      { description: "Engineering blog or tech talk published", manual: true },
      { description: "At least one inbound engineering hire from reputation", manual: true },
    ],
    estimatedDurationWeeks: 12,
    difficulty: 2,
    obstacles: [
      {
        name: "Tech Debt Reckoning",
        description: "The codebase has been growing without standards. New engineers spend weeks ramping up because nothing is documented and everything is a special case.",
        source: "narrative",
        domain: "engineering",
      },
      {
        name: "The Burnout Spiral",
        description: "Your senior engineers are working 60-hour weeks and losing steam. The pace that built the MVP isn't sustainable for a growing team.",
        source: "narrative",
        domain: "people",
      },
    ],
    decisionPoints: [
      {
        title: "Move Fast or Build Foundation",
        description: "Your team wants to spend 2 sprints on tooling, testing infrastructure, and documentation. Product wants those sprints for features.",
        choices: [
          {
            label: "Invest in engineering foundation",
            description: "Slower feature delivery for 4 weeks. But shipping velocity doubles after the investment and onboarding time drops 50%.",
            predictedImpacts: { productVelocity: "down", technicalVision: "up", morale: "up" },
          },
          {
            label: "Keep shipping features",
            description: "Maintain product momentum. Address tech debt incrementally. Risk: compounding returns on debt.",
            predictedImpacts: { productVelocity: "up", technicalVision: "neutral", morale: "down" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "metric", metricKey: "headcount", operator: "gte", value: 8 }],
    statsAffected: { technicalVision: "increase", leadership: "increase" },
  },
  {
    id: "hire_leadership_team",
    name: "The Inner Circle",
    narrativeDescription:
      "You've built a company. Now you need to build a leadership team. The transition from doing everything yourself to leading through others is the hardest shift a founder makes.",
    goal: "Hire and onboard VP-level leaders across two key functions",
    domain: "team",
    goalAlignment: ["any"],
    stageRange: { min: "series_a", max: "growth" },
    successCriteria: [
      { description: "Two VP-level hires made and onboarded", manual: true },
      { description: "Weekly leadership team meeting cadence established", manual: true },
    ],
    estimatedDurationWeeks: 16,
    difficulty: 4,
    obstacles: [
      {
        name: "The Delegation Dilemma",
        description: "You hired a VP of Sales but keep jumping into deals. Letting go of the work that built the company is emotionally harder than any business problem.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "The Culture Dilution",
        description: "New leaders bring their own management styles, processes, and expectations. The scrappy startup culture is evolving — and not everyone likes it.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "Comp Compression",
        description: "New VPs are paid more than early employees who built the company. Morale issues are brewing among the founding team.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Promote from Within or Hire External",
        description: "Your best IC wants the VP role. They're loyal and know the product, but they've never managed managers. An external candidate has the experience but not the context.",
        choices: [
          {
            label: "Promote from within",
            description: "Rewards loyalty, maintains culture. But they may struggle with the leap from IC to VP. High culture fit, risky execution.",
            predictedImpacts: { morale: "up", leadership: "neutral", technicalVision: "neutral" },
          },
          {
            label: "Hire externally",
            description: "Proven leadership experience. Fresh perspective. But risks alienating internal candidates and cultural friction.",
            predictedImpacts: { morale: "down", leadership: "up", technicalVision: "up" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "stat", statName: "leadership", minValue: 25 }],
    statsAffected: { leadership: "increase", morale: "increase" },
  },
  {
    id: "cut_burn_rate",
    name: "The Efficiency Sprint",
    narrativeDescription:
      "Every dollar saved is a dollar earned — and a day added to your runway. The market has shifted. Growth at all costs is dead. It's time to prove you can build a lean, efficient machine.",
    goal: "Reduce monthly burn rate by 25% while maintaining growth",
    domain: "operations",
    goalAlignment: ["profitability"],
    stageRange: { min: "seed", max: "growth" },
    successCriteria: [
      { description: "Monthly burn rate reduced by 25%", manual: true },
      { description: "ARR maintained or increased during the reduction", manual: true },
    ],
    estimatedDurationWeeks: 8,
    difficulty: 3,
    obstacles: [
      {
        name: "The Sacred Cows",
        description: "Every team thinks their budget is essential. Cutting marketing feels like cutting growth. Cutting engineering feels like cutting the future. Where do you cut without cutting capability?",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "The Layoff Question",
        description: "The math says headcount is 70% of burn. The deepest cuts come from people. But layoffs destroy morale and lose institutional knowledge.",
        source: "narrative",
        domain: "people",
      },
    ],
    decisionPoints: [
      {
        title: "Cut Headcount or Cut Programs",
        description: "To hit the 25% burn reduction, you can cut 3 positions or eliminate all contractor spend, marketing programs, and office perks.",
        choices: [
          {
            label: "Reduce headcount",
            description: "Painful and fast. Bigger impact. But you lose people and institutional knowledge. Morale hit is severe.",
            predictedImpacts: { burnRate: "down", headcount: "down", morale: "down" },
          },
          {
            label: "Cut programs and discretionary spend",
            description: "Death by a thousand cuts. Less impact per line item. Morale preserved but marketing pipeline dries up.",
            predictedImpacts: { burnRate: "down", brandReputation: "down", morale: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "metric", metricKey: "burnRate", operator: "gt", value: 0 }],
    statsAffected: { financialAcumen: "increase", leadership: "increase" },
  },
  {
    id: "series_b",
    name: "The Growth Round",
    narrativeDescription:
      "Series B is a different game. Investors aren't betting on potential anymore — they're betting on predictability. Repeatable revenue, proven unit economics, and a clear path to market leadership. This is the round that separates companies from startups.",
    goal: "Close a Series B round of $10M+",
    domain: "fundraising",
    goalAlignment: ["ipo", "acquisition"],
    stageRange: { min: "series_a", max: "series_b" },
    successCriteria: [
      { description: "Series B term sheet signed", manual: true },
      { description: "Cash raised >= $10M", manual: true },
    ],
    estimatedDurationWeeks: 14,
    difficulty: 4,
    obstacles: [
      {
        name: "The Metrics Gap",
        description: "Series B investors want SaaS benchmarks: Rule of 40, magic number, payback period. Your financial reporting isn't sophisticated enough to tell the story they need.",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "The Board Dynamics",
        description: "Your Series A lead wants to co-lead the B round but new investors want a fresh lead. Managing existing investor relationships while raising new capital is a balancing act.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Optimize for Valuation or Terms",
        description: "Two offers: $15M at $80M pre-money with standard terms, or $12M at $100M pre-money but with a full ratchet anti-dilution clause.",
        choices: [
          {
            label: "Take the higher amount with standard terms",
            description: "More cash, cleaner terms, lower valuation. Better downside protection if growth slows.",
            predictedImpacts: { runway: "up", fundraising: "up", financialAcumen: "up" },
          },
          {
            label: "Take the higher valuation with aggressive terms",
            description: "Better optics, less dilution on paper. But the full ratchet means any future down round is catastrophic.",
            predictedImpacts: { brandReputation: "up", fundraising: "neutral", financialAcumen: "down" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "quest", questTemplateId: "series_a" }],
    statsAffected: { fundraising: "increase", financialAcumen: "increase", brandReputation: "increase" },
  },
  {
    id: "ten_million_arr",
    name: "The Eight-Figure Climb",
    narrativeDescription:
      "Ten million in recurring revenue is where startups become real companies. The systems, processes, and team that got you to $1M won't get you to $10M. Everything needs to level up — and so do you.",
    goal: "Reach $10M in annual recurring revenue",
    domain: "revenue",
    goalAlignment: ["ipo", "revenue_milestone"],
    stageRange: { min: "series_a", max: "growth" },
    successCriteria: [
      { description: "ARR reaches $10,000,000", metricKey: "arr", threshold: 10_000_000, operator: "gte" },
    ],
    estimatedDurationWeeks: 24,
    difficulty: 4,
    obstacles: [
      {
        name: "The Org Chart Problem",
        description: "At $10M ARR you need directors, managers, and ICs in defined roles. But your org still runs like a 10-person startup where everyone does everything.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "The Multi-Product Question",
        description: "Growth from your core product is decelerating. Do you double down or launch a second product? The market is signaling opportunity, but your team is already stretched.",
        source: "narrative",
        domain: "product",
      },
      {
        name: "Enterprise vs. SMB Tension",
        description: "Enterprise deals bring large checks but long cycles. SMB brings volume but thin margins. Your GTM team is split on where to focus.",
        source: "narrative",
        domain: "sales",
      },
    ],
    decisionPoints: [
      {
        title: "Vertical or Horizontal Expansion",
        description: "Path to $10M: go deeper in your core vertical (healthcare, fintech, etc.) or expand horizontally to adjacent industries.",
        choices: [
          {
            label: "Go deep in core vertical",
            description: "Higher win rates, deeper moats, premium pricing. But smaller total addressable market.",
            predictedImpacts: { salesMastery: "up", productSense: "up", marketPosition: "up" },
          },
          {
            label: "Expand horizontally",
            description: "Larger TAM. More competition. Requires generalizing the product and diversifying the sales motion.",
            predictedImpacts: { marketPosition: "up", brandReputation: "up", productSense: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [{ type: "quest", questTemplateId: "million_arr" }],
    statsAffected: { financialAcumen: "increase", salesMastery: "increase", leadership: "increase" },
  },
  {
    id: "acquisition_readiness",
    name: "The Exit Playbook",
    narrativeDescription:
      "The endgame is in sight. But getting acquired isn't something that happens to you — it's something you prepare for. Clean financials, defensible IP, organized data room, and a story that makes a buyer's board say yes.",
    goal: "Prepare the company for acquisition readiness",
    domain: "operations",
    goalAlignment: ["acquisition"],
    stageRange: { min: "series_a", max: "late_stage" },
    successCriteria: [
      { description: "Financial audit completed with clean opinion", manual: true },
      { description: "Data room assembled and reviewed by advisor", manual: true },
      { description: "At least 2 strategic acquirer conversations initiated", manual: true },
    ],
    estimatedDurationWeeks: 20,
    difficulty: 4,
    obstacles: [
      {
        name: "The Skeletons",
        description: "The audit uncovered issues — inconsistent revenue recognition, undocumented verbal agreements with early customers, a contractor IP assignment gap. Each one is a deal risk.",
        source: "narrative",
        domain: "finance",
      },
      {
        name: "The Retention Risk",
        description: "Key employees hear rumors of an acquisition and start interviewing. If they leave before the deal closes, the acquirer's offer drops or disappears.",
        source: "narrative",
        domain: "people",
      },
      {
        name: "The Valuation Gap",
        description: "Your board thinks the company is worth $100M. The acquirer's first offer is $60M. The gap feels insurmountable.",
        source: "narrative",
      },
    ],
    decisionPoints: [
      {
        title: "Proactive or Reactive Exit",
        description: "Do you hire a banker and run a formal M&A process, or wait for inbound interest and negotiate directly?",
        choices: [
          {
            label: "Hire a banker, run a process",
            description: "Professional process. Competitive tension. 4-5% banker fee. Takes 6-9 months.",
            predictedImpacts: { financialAcumen: "up", brandReputation: "up", burnRate: "up" },
          },
          {
            label: "Negotiate directly with interested parties",
            description: "No fees. Faster if there's strong interest. But less competitive leverage and you're doing the work yourself.",
            predictedImpacts: { financialAcumen: "up", leadership: "up", burnRate: "neutral" },
          },
        ],
      },
    ],
    prerequisites: [
      {
        type: "and",
        conditions: [
          { type: "quest", questTemplateId: "million_arr" },
          { type: "metric", metricKey: "arr", operator: "gte", value: 3_000_000 },
        ],
      },
    ],
    statsAffected: { financialAcumen: "increase", leadership: "increase", brandReputation: "increase" },
  },
];

export function getQuestTemplateById(id: string): QuestTemplate | undefined {
  return QUEST_TEMPLATES.find((q) => q.id === id);
}
