import { NextResponse } from "next/server";
import { z } from "zod";
import { structured } from "@/lib/ai/llm";
import { GradeSchema, QuizSchema } from "@/lib/ai/schemas";
import { fail, handleError, rateLimited } from "@/lib/ai/http";
import { getLanguage } from "@/lib/languages";
import { transcriptForLLM } from "@/lib/transcript";

export const maxDuration = 60;

const Body = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("generate"),
    subject: z.string().max(80),
    lang: z.string(),
    segments: z.array(z.object({ t: z.number(), text: z.string().max(4000), unclear: z.boolean().optional() })).min(1).max(2000),
  }),
  z.object({
    mode: z.literal("grade"),
    question: z.string().max(300),
    options: z.array(z.string().max(120)).length(4),
    spoken: z.string().max(500),
  }),
]);

// generate: five MCQs from today's lecture. grade: map a free-form spoken answer to an option.
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, { error: "bad_request", message: "Invalid quiz request." });
    const body = parsed.data;

    if (body.mode === "grade") {
      const out = await structured(
        GradeSchema,
        "A student answered a multiple-choice question out loud (possibly code-mixed Indian language, with speech recognition errors). Decide which option they chose.",
        `Question: ${body.question}\nOptions:\n${body.options.map((o, i) => `${i}: ${o}`).join("\n")}\nSpoken answer: """${body.spoken}"""`,
      );
      return NextResponse.json(out);
    }

    const l = getLanguage(body.lang);
    const out = await structured(
      QuizSchema,
      `Write exactly 5 multiple-choice questions to revise a ${body.subject} lecture, using only what the transcript covers.
Write questions, options and explanations in ${l.name} the way students speak it (code-mixed is fine; keep technical
terms in English). Each question has 4 options of at most 5 words each (easy to say aloud) and a one-line explanation that refers to what
the teacher said. Mix concept, formula/unit and numerical questions. Vary the position of the correct answer.`,
      `Transcript:\n${transcriptForLLM(body.segments)}`,
    );
    return NextResponse.json(out);
  } catch (e) {
    return handleError(e);
  }
}
