# SPEC.md — The Founder's Journey

## 1. Product Vision

The Founder's Journey is a multiplayer startup simulation game that transforms the chaotic, high-stakes experience of building a company into a structured, narrative-driven quest. It is built for real startup leadership teams — CEO, CTO, CFO, VP Sales, and other executives — who upload their actual company data (financials, metrics) and navigate a Hero's Journey from their current state to a player-defined exit. An AI guide powered by Claude adapts in real time, generating obstacles from real data, narrating the story, and channeling the wisdom of legendary business mentors. The game does not replace reality; it mirrors it. Real-world data feeds the game, and the strategic clarity gained in-game informs real-world decisions.

---

## 2. User Roles & Permissions

| Role | Description | Permissions |
|---|---|---|
| **CEO (Game Owner)** | Creates the company game instance. Final authority on all decisions. | Full CRUD on all game entities. Override any team decision. Approve/reject quest selections. Manage team invites and roles. Upload data. Access all dashboards. Initiate and resolve sync sessions. Create/delete scenario branches. Configure guide persona. |
| **Executive Team Member** | Invited by CEO. Assigned a domain (Engineering, Sales, Finance, Product, etc.). | View all company-level data. Full control over own domain dashboard and domain-level decisions. Propose quests. Vote on major decisions (non-binding without CEO approval). Upload data for own domain. Participate in sync sessions. Consult mentors. Create personal scenario branches (read-only; cannot overwrite main timeline). |
| **Advisor / Observer** | Invited by CEO. Read-only access with ability to comment. | View all dashboards, quest progress, and company data. Add comments and advisory notes on any decision point. Cannot make decisions, upload data, or modify game state. Can consult mentors. |

**Authority Model**: CEO's vote is the only binding vote. In sync sessions, the guide facilitates discussion and surfaces team input, but the CEO confirms the final choice. The CEO can delegate specific decisions to an executive (logged in timeline).

---

## 3. Onboarding Flow

### Screen 1: Welcome & Account Creation
- Headline: "Every great company is a journey. Let's begin yours."
- Sign up with email or Google SSO.
- Personal profile: name, title, avatar (optional).

### Screen 2: Create Your Company
- Company name, industry/sector, current stage (Pre-Seed through Late Stage), founding date, brief description, logo upload (optional).

### Screen 3: Define Your Exit Goal
- Headline: "What does victory look like?"
- Primary win condition: IPO, Acquisition (with target valuation range), Profitability, Revenue Milestone (user-defined), or Custom.
- Target timeline: "By when?" (date picker).
- Optional secondary goals: "Build a world-class team," "Become category leader," "Create lasting social impact."

### Screen 4: Invite Your Team
- Headline: "No founder succeeds alone."
- Invite by email with role (Executive or Advisor) and domain (Engineering, Sales, Finance, Product, Marketing, Operations, People, Custom).
- Skip option: "I'll go solo for now."
- Minimum for multiplayer: CEO + 1 executive.

### Screen 5: Initial Data Upload
- Two upload slots: Financial Model (CSV/Excel, monthly) and Key Metrics (CSV/Excel, weekly).
- Template downloads provided.
- "I don't have this yet" option: guide will ask for estimates in conversation.
- Data preview table after upload for confirmation.

### Screen 6: Choose Your Guide Persona
- Card-based selection of pre-built mentor personas (see Section 9).
- "Create Custom Mentor" button.
- "Neutral Guide" option.
- Sample quote on each card.

### Screen 7: First Guide Conversation
- Guide Chamber opens. Guide greets in character.
- Guide asks 5-8 contextual questions about the company situation (biggest challenge, runway, revenue trajectory, morale, concerns, investors, competition, top priority).
- Answers feed game state. Guide synthesizes a "State of the Company" narrative.

### Screen 8: First Quest Selection
- Guide proposes 2-3 starting quests based on data and conversation.
- Each quest card: name, description, duration, key stats affected, difficulty.
- CEO selects. Journey map renders with first quest as next waypoint.

---

## 4. Core Game Loop

### Weekly Micro-Cycle (Async)

| Step | Who | What Happens |
|---|---|---|
| 1. Data Upload | CEO or designated exec | Upload weekly metrics CSV (< 2 min). |
| 2. Game State Update | System | Metrics parsed, validated, mapped to RPG stats. Deltas calculated. |
| 3. Guide Briefing | AI Guide (async, per player) | Personalized briefing: what changed, on track vs off track, upcoming obstacles. |
| 4. Domain Work | Each exec (async) | Respond to domain-specific challenges surfaced by guide. |
| 5. Activity Feed | System | All decisions and progress visible to team. |

### Monthly Macro-Cycle (Sync + Async)

| Step | Who | What Happens |
|---|---|---|
| 1. Financial Upload | CEO / CFO | Upload monthly financial model. |
| 2. Deep State Update | System | Full recalculation: runway, burn rate, market position. |
| 3. Strategic Briefing | AI Guide | Monthly narrative summary: wins, losses, trajectory. Critical decision highlighted. |
| 4. Sync Session (War Room) | Full team | Guide presents major decision. Team discusses. CEO decides. |
| 5. Quest Evaluation | System + Guide | On Track, At Risk, or Failed. |
| 6. Milestone Check | System | If success criteria met: celebration, next quest selection. |
| 7. Consequences | System | If failed: stat penalties (burn increases, morale drops). Guide narrates setback and recovery options. |
| 8. Next Quest | CEO + Guide | New quest proposal or remediation quest. |

### Checkpoint System
- Auto-created at quest starts and major decision points.
- Store: full game state snapshot, all stats, uploaded data, quest status.
- Used for Scenario Mode branching.

---

## 5. The Guide System

### Prompt Architecture (Layered)

```
Layer 1: Base Guide Personality
  "You are the Guide in The Founder's Journey..."
  [Narrator, strategist, coach. Direct, insightful, never sycophantic.]

Layer 2: Mentor Persona Overlay
  [Injected based on selected persona]
  Example: "Channel Jeff Bezos's philosophy: customer obsession,
  long-term thinking, disagree-and-commit..."

Layer 3: Company Context
  [From game state: company name, stage, ARR, burn, runway,
  team size, challenges, recent data deltas]

Layer 4: Current Interaction Context
  [Where the player is, active quest, current obstacle,
  player's last message]
```

### Guide Behaviors

| Behavior | Description |
|---|---|
| **Narration** | Wraps data in story. "Your runway dropped from 14 to 11 months. The clock ticks louder." |
| **Obstacle Generation** | Analyzes data for anomalies → creates narrative obstacles. |
| **Probing Questions** | Asks questions the team might be avoiding. |
| **Decision Framing** | Presents options with trade-offs, never prescribing one path. |
| **Celebration** | Narrates milestone victories. |
| **Adaptation** | Tone shifts based on mentor persona. |

### Example: Weekly Briefing (Bezos Persona)

```
GUIDE: Week 12 report. Two things that matter.

First — MRR grew 8% week-over-week. Third consecutive week above 5%.
The flywheel is turning. Do not touch it.

Second — sales pipeline dropped 22%. You closed deals but did not
reflenish top of funnel. The moment you stop filling the pipeline is
the moment you start dying — you just do not feel it for 90 days.

Question: What is your team doing this week to rebuild pipeline?
```

### Example: Quest Selection

```
GUIDE: You completed "Achieve Product-Market Fit." NPS hit 52, churn
below 3%, three enterprise renewals without discounting. This is real.

Three paths forward:

1. "Raise Series A" — Metrics support a raise. But fundraising
   consumes the CEO for 8-12 weeks. Risk: execution stalls.

2. "Scale the Sales Engine" — Double down on revenue first. Stronger
   at the table, but slower without capital.

3. "Land the Whale" — One enterprise prospect at 10x current ACV.
   Changes the narrative. But 6-month sales cycle, no guarantee.

Each path changes the game. What draws you?
```

---

## 6. Quest & Milestone System

### Quest Structure

| Component | Description |
|---|---|
| **Name** | Short, evocative. E.g., "The Series A Crucible" |
| **Narrative Description** | 2-3 story sentences. |
| **Goal** | Specific outcome. |
| **Success Criteria** | Measurable, checked against real data. |
| **Estimated Duration** | Weeks or months. |
| **Obstacles** | 2-5, some data-generated, some narrative. |
| **Decision Points** | 1-3 major choices. |
| **Stats Affected** | Which RPG stats change. |
| **Difficulty** | 1-5 stars. |
| **Prerequisites** | Other quests or stat thresholds. |
| **Time Pressure** | Optional countdown (e.g., runway-based). |

### Example Quests

**Raise Series A — "The Series A Crucible"**
- Goal: Close a round of $3M+
- Success criteria: Manual confirmation of term sheet + financial data shows cash injection >= $3M
- Duration: 8-12 weeks
- Obstacles: Dry Pipeline, Due Diligence Deep Dive, Term Sheet Tug-of-War, The Partner Meeting
- Decision points: Lower valuation for speed vs. hold out; Strategic vs. financial investor
- Difficulty: 4/5

**Product-Market Fit — "The Signal in the Noise"**
- Goal: Demonstrate repeatable PMF
- Success criteria: Churn < 5% for 3 months + NPS > 40 + positive net revenue retention in one cohort
- Duration: 8-16 weeks
- Obstacles: Feature Creep, Vocal Minority, Metric Mirage
- Difficulty: 3/5

**Enterprise Customer — "The Whale Hunt"**
- Goal: Close contract at 5x+ average ACV
- Duration: 12-24 weeks
- Obstacles: Security Audit, Champion Leaves, Scope Creep
- Difficulty: 4/5

**$1M ARR — "The Million-Dollar Mark"**
- Success criteria: Uploaded ARR >= $1,000,000
- Obstacles: Generated dynamically from data
- Difficulty: 3/5

**Hire VP Engineering — "The Right Hand"**
- Goal: Hire and onboard VP Engineering
- Obstacles: Compensation Crunch, Culture Clash, Counter-Offer
- Difficulty: 3/5

### Obstacle Generation from Data

| Data Signal | Obstacle |
|---|---|
| Churn > 2x previous month | "Customer Exodus" |
| Burn rate > 120% of plan | "Cash Bleed" |
| Pipeline drops > 30% | "Dry Pipeline" |
| NPS drops below 20 | "Loyalty Crisis" |
| Headcount grows, velocity drops | "Growing Pains" |
| Revenue misses forecast > 20% | "The Miss" |
| Runway < 6 months | "The Clock" |

### Decision Point Mechanics
- 2-4 options with tradeoffs
- Predicted stat impacts (directional, not exact)
- Guide commentary (flavored by mentor persona)
- Team vote (non-binding) + CEO final decision
- Consequences applied immediately
- Outcome narrative in timeline

---

## 7. RPG Stats & Progression

### Company Stats (from real data)

| Stat | Source | Description |
|---|---|---|
| ARR | Uploaded | Annual recurring revenue |
| Burn Rate | Uploaded | Monthly cash outflow |
| Runway | Calculated | Cash / Burn in months |
| Team Size | Uploaded | Total headcount |
| Market Position | Composite (1-100) | Revenue growth, customer count, brand |
| Brand Reputation | Game events + data (1-100) | Wins increase, failures decrease |
| Morale | Guide assessment + data (1-100) | Team growth, turnover, quest success |
| Product Velocity | Uploaded (relative) | Deploy frequency, feature completion |

### Executive Skills (Per Player)

| Skill | Description |
|---|---|
| Technical Vision | Architecture, platform, build-vs-buy decisions |
| Sales Mastery | Deals, pipeline, customer relationships |
| Financial Acumen | Cash management, fundraising efficiency |
| Leadership | Team building, morale, hiring, conflict resolution |
| Fundraising | Investor relationships, pitch effectiveness |
| Product Sense | What to build, prioritization, PMF |

### How Stats Change

**From real data (primary):**
- ARR grows > 10% MoM → Sales Mastery +1, Market Position +2
- Burn decreases while ARR grows → Financial Acumen +2
- Successful fundraise → Fundraising +3
- Churn decreases 3 months → Product Sense +1

**From game decisions (secondary):**
- Quest completed → +1 primary stat, +1 involved exec skill
- Quest failed → -1 primary stat, Morale -5
- Bold decision that pays off → +2 relevant skill

### Levels (1-10)

| Level | Title | XP |
|---|---|---|
| 1 | Novice | 0 |
| 2 | Apprentice | 10 |
| 3 | Practitioner | 25 |
| 4 | Skilled | 45 |
| 5 | Expert | 70 |
| 6 | Master | 100 |
| 7 | Veteran | 140 |
| 8 | Elite | 190 |
| 9 | Legendary | 250 |
| 10 | Founder's Peak | 325 |

Each +1 stat change = 5 XP. Level-ups trigger guide narrative.

### Capability Unlocks
- Level 3: Access intermediate quests in that domain
- Level 5: Mentor other team members (+0.5x XP)
- Level 5 Fundraising: "Warm Intro" — better investor scenario paths
- Level 5 Sales: "Deal Architect" — extra options in sales decisions
- Level 7: Access advanced quests
- Level 7 Leadership: "Culture Shield" — morale drops halved
- Level 10: "Legendary" badge, guide references expertise

---

## 8. Multiplayer System

### Async Domain Work
Each executive has a **Domain Dashboard** showing:
- Domain health metrics specific to their area
- Active domain obstacles
- Pending domain-level decisions
- Domain journal (decisions and outcomes)

Executives make domain decisions independently, logged in Activity Feed.

### Sync Sessions (War Room)

**Triggered by:** Major decision points, monthly review, CEO manual call, cross-domain obstacles.

**Flow:**
1. CEO schedules → team notified with agenda
2. Guide opens session with decision context
3. Domain reports from each exec
4. Free-form team discussion (guide interjects with data)
5. Advisory vote from each exec
6. CEO decides (final, logged)
7. Guide narrates outcome

Sessions can be real-time or async (24-hour window). CEO chooses mode.

### Notifications

| Event | Channel |
|---|---|
| Sync session scheduled | In-app + email |
| New domain obstacle | In-app + email |
| Data uploaded | In-app |
| Decision awaiting input | In-app + email |
| Milestone reached/failed | In-app + email |
| CEO override | In-app |

### Activity Feed
Chronological team-wide feed: data uploads, domain decisions, quest progress, guide observations, sync summaries, milestone celebrations. Filterable by type.

---

## 9. Mentor / Advisor Personas

### Pre-Built Personas

| Persona | Philosophy | Tone |
|---|---|---|
| **The Bezos** | Customer obsession, long-term, Day 1 mentality | Direct, analytical, penetrating questions |
| **The Jobs** | Product perfection, simplicity, reality distortion | Demanding, visionary, impatient with mediocrity |
| **The Collison** | Developer experience, craft, long horizons | Thoughtful, technical, precise |
| **The Horowitz** | Wartime CEO, hard things, management as skill | Blunt, empathetic, uses analogies |
| **The Graham** | Do things that don't scale, talk to users, launch fast | Intellectual, Socratic, essay-like |

### Custom Mentor Creation
1. Navigate to Mentor Council → "Create Custom Mentor"
2. Provide name and description
3. Upload source materials: articles, transcripts, book excerpts, personal notes, URLs (TXT, PDF, DOCX, CSV). Max 100K tokens.
4. System extracts themes, style, frameworks, key phrases, expertise areas
5. Generates Layer 2 prompt overlay
6. User reviews sample conversation and adjusts
7. Saved and available for selection

### Consulting a Mentor
- Navigate to Mentor Council → select mentor → present question/context
- Mentor responds in character using company context
- Multiple mentors can be consulted on same question
- Responses saved and referenceable in War Room

---

## 10. Scenario Mode (Time Travel)

### Forking
1. Timeline view → click checkpoint → "Create Scenario Branch"
2. Name the scenario
3. System copies full game state at checkpoint
4. Scenario branch visually distinct (dashed line, different color)

### Playing a Scenario
- Make different decisions at the branching point
- Guide active but labeled "SCENARIO MODE"
- For future periods: system generates simulated data from historical trends + decision impact modeling
- Simulated data visually marked ("Projected")

### Comparing Outcomes
- Scenario Lab: side-by-side comparison
- Left: main timeline stats. Right: scenario stats. Delta indicators.
- Up to 3 scenarios compared simultaneously
- Key metrics: ARR trajectory, runway, morale, market position, time-to-exit

### Merging Lessons
- Scenarios cannot overwrite main timeline
- "Extract Insight" creates a written summary pinned to main timeline checkpoint
- Insights saved for future reference

---

## 11. Data Integration

### Upload Flow
1. Company Profile → Data Uploads
2. Select type: Financial (Monthly) or Metrics (Weekly)
3. Drag-and-drop or file picker (CSV, XLSX, XLS)
4. Preview table with auto-mapped columns
5. User confirms or manually maps
6. Validation runs
7. Resolve errors
8. Commit → game state recalculates → guide generates briefing

### Financial Model Format (Monthly)

| Column | Required | Example |
|---|---|---|
| month | Yes | 2026-01 |
| revenue | Yes | 125000 |
| recurring_revenue | Yes | 110000 |
| total_expenses | Yes | 180000 |
| cash_balance | Yes | 1450000 |
| headcount | Yes | 18 |
| new_customers | No | 12 |
| churned_customers | No | 2 |
| total_customers | No | 85 |
| gross_margin | No | 72 |
| fundraise_amount | No | 0 |

### Key Metrics Format (Weekly)

| Column | Required | Example |
|---|---|---|
| week_ending | Yes | 2026-02-07 |
| mrr | Yes | 115000 |
| new_deals | No | 3 |
| pipeline_value | No | 450000 |
| churn_rate | No | 2.1 |
| nps_score | No | 48 |
| deployment_frequency | No | 8 |
| active_users | No | 1200 |
| conversion_rate | No | 12.5 |

### Data Validation
- Required fields missing → Error (blocks upload)
- Negative revenue → Warning
- Cash dropped > 50% → Warning
- Headcount changed > 50% → Warning
- Unrecognized date format → Error
- Duplicate dates → Error

### Manual Override
- Any stat overridable from Company Profile → Manual Adjustments
- Logged in timeline with note
- Flagged visually on dashboards

---

## 12. Screen Descriptions

### Command Bridge (Home)
- **Top bar**: Company name, current quest, days active, runway countdown
- **Journey Map (center)**: Board-game path with completed milestones (glowing), current position (pulsing), upcoming (dimmed). Landscape evolves with stage.
- **Right sidebar**: Key metrics with sparklines and deltas
- **Left sidebar**: Current quest card with progress bar, obstacles, next action
- **Bottom**: Activity feed (filterable)
- **FAB**: "Talk to Guide" opens Guide Chamber

### Guide Chamber
- Full chat interface (full-screen or slide-over)
- Guide messages styled distinctly with inline data cards (mini-charts)
- Collapsible context sidebar (quest, obstacles, recent data)
- Text input with data references (@ARR, @quest, @obstacle)
- Persona indicator (avatar + name)
- Searchable conversation history

### Quest Board
- Active quest hero card (progress, obstacles, decisions, criteria)
- Available quests grid (unlocked). Grayed cards for locked quests with requirements on hover.
- Completed quests archive
- Quest detail modal

### War Room
- Decision context panel (top): guide framing, data, stakes
- Options panel (center): 2-4 cards with description, predicted impacts, guide commentary
- Team discussion (right): real-time chat, color-coded by role
- Vote panel (bottom): per-exec votes with tally
- CEO Decision button (CEO only)
- Post-decision narrative

### Company Profile
- Company info (editable by CEO)
- Stats dashboard with full history charts
- Data uploads section (history, upload button, templates)
- Manual adjustments form
- Settings (notifications, pacing)

### Scenario Lab
- Timeline with checkpoint markers (horizontal)
- Scenario branches fork downward
- Scenario list sidebar (active, archived)
- Comparison view: side-by-side stats with delta indicators
- Create scenario button → checkpoint selector → naming

### Mentor Council
- Mentor gallery grid (portraits, quotes)
- Mentor detail modal (philosophy, style, expertise, sample convo)
- "Consult This Mentor" button → chat interface with mentor
- "Create Custom Mentor" → upload/config flow

### Team View
- Player roster (cards: name, role, domain, top 3 skills)
- Player detail (full stat sheet, XP bars, level history, domain summary)
- Domain dashboard per player
- Invite button (CEO)
- Role management (CEO)

### Timeline
- Chronological vertical feed of all events
- Filters: event type, player, quest, date range
- Checkpoint markers (hover for snapshot, click for scenario branch)
- Export: CSV or PDF for board reporting

---

## 13. Data Model

### Key Entities

**Company**: id, name, industry, stage, founded_date, description, logo_url, exit_goal_type, exit_goal_value, exit_goal_deadline, secondary_goals

**Player**: id, company_id, user_id, name, email, role (CEO/Executive/Advisor), domain, avatar_url, is_active

**PlayerStats**: id, player_id, technical_vision, sales_mastery, financial_acumen, leadership, fundraising, product_sense, snapshot_date

**Quest**: id, company_id, name, narrative_description, goal, success_criteria (json), estimated_duration_weeks, difficulty (1-5), status (Available/Active/Completed/Failed/Locked), started_at, completed_at, outcome_narrative, prerequisites (json), stats_affected (json)

**Milestone**: id, quest_id, name, description, criteria (json), is_reached, reached_at, narrative

**Obstacle**: id, quest_id, company_id, name, description, source (DataGenerated/Narrative/PlayerCreated), data_trigger (json), status (Active/Resolved/Escalated/Expired), resolution, domain

**DecisionPoint**: id, quest_id, obstacle_id (optional), title, description, guide_framing, status (Pending/InProgress/Decided/Expired), decided_by (player_id), is_sync_required

**Choice**: id, decision_point_id, label, description, predicted_impacts (json), actual_impacts (json), is_selected, votes (json), guide_commentary, mentor_commentary (json)

**Checkpoint**: id, company_id, name, trigger (QuestStart/DecisionPoint/MilestoneReached/Manual), game_state_snapshot (json), quest_id, decision_point_id

**Scenario**: id, company_id, checkpoint_id, name, description, status (Active/Archived), game_state (json), insights (json), created_by

**MentorPersona**: id, company_id (null for pre-built), name, description, philosophy, communication_style, key_phrases (json), areas_of_expertise (json), prompt_layer (text), source_materials (json), is_prebuilt

**GuideConversation**: id, company_id, player_id, mentor_persona_id (optional), context_type (GuideChamber/WarRoom/MentorConsultation/QuestBriefing), quest_id, messages (json)

**DataUpload**: id, company_id, uploaded_by, upload_type (FinancialMonthly/MetricsWeekly), file_url, file_name, status (Processing/Validated/Error/Applied), validation_errors (json), column_mapping (json), parsed_data (json)

**GameEvent**: id, company_id, event_type, title, description, player_id, quest_id, data (json), created_at

**CompanyMetrics**: id, company_id, date, period_type (Weekly/Monthly), arr, mrr, burn_rate, cash_balance, runway_months, headcount, total_customers, new_customers, churned_customers, churn_rate, nps_score, pipeline_value, deployment_frequency, market_position, brand_reputation, morale, product_velocity, source (Upload/Calculated/Manual), data_upload_id

---

## 14. Tech Stack Recommendation

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | Next.js 14+ (App Router, RSC) | SSR, TypeScript, React ecosystem |
| **UI** | Tailwind CSS + shadcn/ui | Rapid, consistent, accessible |
| **Charts** | Recharts or Visx | Sparklines, trends, comparisons |
| **Journey Map** | React Flow or custom SVG/Canvas | Node-based map with zoom/pan |
| **Backend/API** | Next.js API Routes + tRPC | Co-located, end-to-end type safety |
| **Database** | PostgreSQL via Supabase | Relational model, JSON columns, auth, realtime, storage |
| **ORM** | Drizzle ORM | Type-safe, lightweight, SQL-like |
| **AI** | Claude API (Sonnet for guide, Haiku for summaries) | Strong reasoning, streaming |
| **AI SDK** | Vercel AI SDK | Streaming, tool use, conversation management |
| **Real-Time** | Supabase Realtime | WebSocket for War Room, activity feed |
| **File Processing** | Papa Parse (CSV) + SheetJS (Excel) | Browser-side parsing, instant preview |
| **Auth** | Supabase Auth | Email + Google SSO, row-level security |
| **Background Jobs** | Inngest | Event-driven: data processing, briefings, notifications |
| **Email** | Resend | Transactional: invites, notifications, digests |
| **Deployment** | Vercel | Native Next.js, edge functions, preview deploys |
| **Monitoring** | Sentry + PostHog | Errors + product analytics |

### Architecture Notes
- **Multi-tenancy**: All queries scoped by company_id. Supabase RLS for isolation.
- **AI Token Management**: Sliding window for conversations (last 10-15 messages full, older summarized by Haiku). Company context regenerated each turn.
- **Game State Consistency**: Single `updateGameState` function applies changes transactionally, generates events, creates checkpoints, triggers notifications.

---

## 15. MVP Scope (Phase 1)

### In Scope

| Feature | MVP Scope |
|---|---|
| Onboarding | Full flow: company, exit goal, team invite (up to 2), data upload, guide intro, first quest |
| Core Loop | Weekly upload, state update, guide briefing, one active quest, decisions, completion/failure |
| Guide | Full conversational guide. Layered prompts. One pre-built persona (The Graham) + Neutral. No custom mentors. |
| Quests | 5 templates (Series A, PMF, Enterprise Customer, $1M ARR, VP Eng Hire). One active at a time. |
| Obstacles | Data-driven generation for 7 core signals. 2-3 options per obstacle. |
| RPG Stats | All company and exec stats. XP and levels. No capability unlocks yet. |
| Data Upload | CSV for financial + metrics. Templates. Validation. Column mapping. Manual override. |
| Command Bridge | Simplified journey map (linear). Metrics panel. Quest card. Activity feed. |
| Guide Chamber | Full chat. History. Context sidebar. |
| Quest Board | Active detail, available list, completed archive. |
| Company Profile | Info, stats, uploads, manual adjustments. |
| Timeline | Event feed, filtering, checkpoint markers (view only — no branching). |
| Team View | Roster with stats. Basic domain assignment. |
| Auth | Email + Google SSO. Company-scoped. |
| Notifications | In-app only. |

### Out of Scope (Phase 1)
- War Room (async decisions only, CEO decides directly)
- Scenario Mode (checkpoints created but no branching)
- Mentor Council (no custom mentors, only The Graham + Neutral)
- Domain Dashboards
- Email notifications
- Journey map illustration/animation
- Capability unlocks
- Mobile optimization

### MVP Success Criteria
1. CEO onboards, uploads data, starts a quest
2. Guide generates meaningful briefing from data
3. At least one obstacle surfaced from real data
4. Team navigates a decision point with stat consequences
5. Quest can complete or fail based on real data matching criteria
6. Team wants to upload data again next week

---

## 16. Phase 2+ Roadmap

| Phase | Focus | Timeline |
|---|---|---|
| **Phase 2** | Multiplayer & Sync: War Room, domain dashboards, email notifications, async decisions | Weeks 8-14 |
| **Phase 3** | Mentors & Personas: All 5 pre-built, custom creation, multi-mentor consultation | Weeks 14-20 |
| **Phase 4** | Scenario Mode: Checkpoint branching, scenario play, comparison, insight extraction | Weeks 20-26 |
| **Phase 5** | Visual Polish: Illustrated journey map, celebrations, stat visualizations, capability unlocks | Weeks 26-32 |
| **Phase 6** | Expansion: Quest builder, API integrations, mobile companion, community templates, board reporting | Weeks 32+ |

---

## 17. Open Questions & Risks

### Open Questions

| # | Question | Impact |
|---|---|---|
| 1 | How narrative vs. analytical should the guide default? | High — defines product tone. Start 70/30 narrative/analytical, make adjustable. |
| 2 | What if a company has no data to upload? | Medium — consider "Projection Mode" where guide estimates from interview. |
| 3 | How to handle guide hallucinating business advice? | High — guide presents options, never prescribes. Prominent disclaimer. Cite data. |
| 4 | Strict metric-based or qualitative quest criteria? | Medium — hybrid: some auto-evaluated, some manual CEO confirmation. |
| 5 | How to handle long periods of no upload? | Medium — 2-week nudge, 4-week hibernation, easy reactivation. |
| 6 | How granular should RPG stats be? | Low-medium — playtest with 6 skills, adjust based on feedback. |
| 7 | Single "company health score"? | Low — optional view, not primary metric. |
| 8 | Pricing model? | High (business) — out of scope, decide before public launch. |
| 9 | AI cost management? | High — Sonnet for deep, Haiku for light. Context limits. Monitor per-company usage. |
| 10 | Scenario projections: deterministic or AI-generated? | Medium — deterministic base + AI narrative overlay. |

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Guide gives bad advice users follow | Medium | High | Disclaimer, options-not-prescriptions, cite data, ToS |
| Users stop uploading data | High | High | Fast uploads (< 2 min), immediate value, reminders, visible stalling |
| AI costs grow faster than revenue | Medium | High | Token budgets, Haiku for light tasks, caching, summarize history |
| Multiplayer coordination too hard | Medium | Medium | Async-first, sync optional, CEO can solo with AI for missing roles |
| Game feels gimmicky | Medium | High | Core value = guide insights + decision framing, not gamification chrome |
| Data security concerns | Medium | High | Encryption, SOC2 roadmap, clear retention policy, delete option, isolation |
| Scope creep in MVP | High | Medium | Clear MVP boundary, ship in 8 weeks |
| Mentor personas feel inauthentic | Medium | Low-Med | Based on public philosophy, disclaim AI interpretation, custom from user material |
| Quest templates feel generic | Medium | Medium | Guide adapts to context using real data, templates are starting points |
