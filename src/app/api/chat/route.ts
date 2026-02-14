import { anthropic } from "@ai-sdk/anthropic";
import { streamText, type UIMessage, convertToModelMessages } from "ai";
import { composeSystemPrompt, type CompanyContext, type InteractionContext } from "@/lib/ai/prompt-layers";
import { getMentorById } from "@/lib/ai/mentors";

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    companyContext,
    interactionContext,
    mentorId,
  }: {
    messages: UIMessage[];
    companyContext: CompanyContext;
    interactionContext: InteractionContext;
    mentorId: string;
  } = await req.json();

  const mentor = getMentorById(mentorId);
  const persona = mentor
    ? { name: mentor.name, promptLayer: mentor.promptLayer }
    : null;

  const systemPrompt = composeSystemPrompt(persona, companyContext, interactionContext);

  const modelMessages = await convertToModelMessages(messages);

  const result = streamText({
    model: anthropic("claude-sonnet-4-20250514"),
    system: systemPrompt,
    messages: modelMessages,
  });

  return result.toTextStreamResponse();
}
