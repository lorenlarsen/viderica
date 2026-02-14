import OpenAI from "openai";
import { MENTOR_VOICES } from "@/lib/ai/mentors";

export const maxDuration = 60;

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response("OPENAI_API_KEY not configured", { status: 500 });
  }

  const openai = new OpenAI({ apiKey });

  const { text, mentorId }: { text: string; mentorId: string } =
    await req.json();

  if (!text || text.length === 0) {
    return new Response("Missing text", { status: 400 });
  }

  // Cap at ~4000 chars to keep costs reasonable per request
  const truncated = text.slice(0, 4000);

  const voice = (MENTOR_VOICES[mentorId] ?? "alloy") as
    | "alloy"
    | "ash"
    | "echo"
    | "fable"
    | "onyx"
    | "sage"
    | "shimmer";

  const response = await openai.audio.speech.create({
    model: "tts-1",
    voice,
    input: truncated,
    response_format: "mp3",
  });

  const buffer = Buffer.from(await response.arrayBuffer());

  return new Response(buffer, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": buffer.length.toString(),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
