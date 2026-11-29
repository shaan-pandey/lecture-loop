import { NextResponse } from "next/server";
import { z } from "zod";
import { structured } from "@/lib/ai/llm";
import { DoubtSchema } from "@/lib/ai/schemas";
import { fail, handleError, rateLimited } from "@/lib/ai/http";
import { getLanguage } from "@/lib/languages";
import { transcriptForLLM } from "@/lib/transcript";

export const maxDuration = 60;

const Body = z.object({
  question: z.string().min(1).max(1000),
  lang: z.string(),
  subject: z.string().max(80),
  segments: z.array(z.object({ t: z.number(), text: z.string().max(4000), unclear: z.boolean().optional() })).max(2000),
});

// Answers a student's doubt using ONLY this lecture's transcript, with timestamps.
// If the class didn't cover it, says so and gives a general answer that the UI labels "not from class".
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, { error: "bad_request", message: "Invalid doubt request." });
    const { question, lang, subject, segments } = parsed.data;
    const l = getLanguage(lang);
    const out = await structured(
      DoubtSchema,
      `You are a patient study buddy for an Indian college student. Answer their doubt about a ${subject} lecture.
Rules:
- Use ONLY the lecture transcript to decide what the teacher said. Refer to the teacher as "Ma'am/Sir" naturally.
- Reply in the SAME language and style the student used (${l.name}; if they mixed Hindi and English in Roman script,
  reply in Roman Hinglish). Keep it short and spoken-friendly: 2-4 sentences, no markdown.
- timestamps: the [t=SECONDS] numbers of the 1-3 transcript lines that actually answer the question.
- If the transcript does not cover the question: coveredInClass=false, answer = one sentence saying the class
  didn't cover it, generalAnswer = a short general explanation. Otherwise generalAnswer=null.`,
      `Transcript:\n${transcriptForLLM(segments)}\n\nStudent's question: """${question}"""`,
    );
    return NextResponse.json(out);
  } catch (e) {
    return handleError(e);
  }
}
