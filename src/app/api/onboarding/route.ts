import { createClient } from "@/lib/supabase/server";
import { createPlayerAndCompany } from "@/lib/db/queries/player";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { companyName, industry, stage, exitGoalType, exitGoalValue } = body;

  if (!companyName || !stage || !exitGoalType) {
    return NextResponse.json(
      { error: "companyName, stage, and exitGoalType are required" },
      { status: 400 }
    );
  }

  // Validate enums
  const validStages = ["pre_seed", "seed", "series_a", "series_b", "growth", "late_stage"];
  const validExitGoals = ["ipo", "acquisition", "profitability", "revenue_milestone", "custom"];

  if (!validStages.includes(stage)) {
    return NextResponse.json({ error: `Invalid stage: ${stage}` }, { status: 400 });
  }
  if (!validExitGoals.includes(exitGoalType)) {
    return NextResponse.json({ error: `Invalid exitGoalType: ${exitGoalType}` }, { status: 400 });
  }

  try {
    const result = await createPlayerAndCompany({
      userId: user.id,
      name: user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "Founder",
      email: user.email ?? "",
      companyName,
      industry: industry ?? undefined,
      stage,
      exitGoalType,
      exitGoalValue: exitGoalValue ?? undefined,
    });

    return NextResponse.json({
      playerId: result.player.id,
      companyId: result.company.id,
    });
  } catch (err) {
    console.error("Onboarding error:", err);
    return NextResponse.json(
      { error: "Failed to create company" },
      { status: 500 }
    );
  }
}
