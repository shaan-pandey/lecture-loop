import { NextResponse } from "next/server";
import { z } from "zod";
import { structured } from "@/lib/ai/llm";
import { CornellSchema, LectureAnalysisSchema } from "@/lib/ai/schemas";
import { fail, handleError, rateLimited } from "@/lib/ai/http";
import { getLanguage } from "@/lib/languages";
import { transcriptForLLM } from "@/lib/transcript";
import { resolveRelativeDate } from "@/lib/dates";

export const maxDuration = 60;

const Segment = z.object({ t: z.number(), text: z.string().max(4000), unclear: z.boolean().optional() });

const Body = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("generate"),
    subject: z.string().max(80),
    lectureDate: z.string().describe("Local date-time of the lecture, YYYY-MM-DDTHH:mm"),
    lang: z.string(),
    segments: z.array(Segment).min(1).max(2000),
  }),
  z.object({ mode: z.literal("translate"), lang: z.string(), notes: CornellSchema }),
]);

// generate: transcript -> Cornell notes + unexplained terms + tests/homework (dates resolved)
// translate: Cornell notes -> the student's reply language
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, { error: "bad_request", message: "Invalid notes request." });
    const body = parsed.data;
    const lang = getLanguage(body.lang);

    if (body.mode === "translate") {
      const system = `You are a translator. Translate EVERY string you are given into ${lang.name} (${lang.native}), written in
${lang.native} script${lang.code === "en-IN" ? "" : ", not in English and not in Roman letters"}. Use simple everyday words a college
student would use. Keep formulas, symbols, units and table/column names (like ΔS, J/K, StudentID, 1NF) unchanged; common
technical words may stay in English inside the ${lang.native} sentence. Keep the same number of items and the same order.`;
      const notes = await structured(CornellSchema, system, JSON.stringify(body.notes));
      // Models sometimes skip a list. Re-translate any item that came back unchanged, in one more call.
      const keys = ["questions", "bullets", "summary"] as const;
      const missed = keys.flatMap((k) => notes[k].map((v, i) => ({ k, i, src: body.notes[k][i] ?? v })).filter((x) => notes[x.k][x.i] === x.src));
      if (missed.length && lang.code !== "en-IN") {
        const fix = await structured(
          z.object({ items: z.array(z.string()).length(missed.length) }),
          system,
          JSON.stringify({ items: missed.map((m) => m.src) }),
        ).catch(() => null);
        fix?.items.forEach((t, j) => (notes[missed[j].k][missed[j].i] = t));
      }
      return NextResponse.json({ notes });
    }

    const d = new Date(body.lectureDate);
    const weekday = d.toLocaleDateString("en-US", { weekday: "long" });
    const out = await structured(
      LectureAnalysisSchema,
      `You turn a classroom lecture transcript from an Indian college into study material.
The teacher speaks code-mixed language (e.g. Hinglish, Tanglish) with a regional accent; the transcript may contain
speech-recognition errors and "[unclear]" parts. Never invent content that is not in the transcript.

1. notes: Cornell notes in the SAME language mix and script the teacher used (do not translate).
   questions = 3-6 key questions a student should be able to answer; bullets = 5-12 concise points incl. formulas/units;
   summary = exactly 3 lines.
2. terms: ONLY technical terms the teacher used WITHOUT explaining them. If the teacher defined or explained a term
   anywhere in the transcript (e.g. "X kya hai? ..." or gave its meaning or an example), DO NOT include it.
   Usually 0-4 terms. explanation = exactly two short lines (joined with \\n) in ${lang.name}, simple words,
   for a first-generation college student.
3. tasks: tests/exams/quizzes and homework/assignments the teacher announced.
   The lecture happened on ${weekday}, ${body.lectureDate.slice(0, 10)} at ${body.lectureDate.slice(11, 16)}.
   Resolve relative dates: "aaj"=today, "kal"=tomorrow (after a lecture, kal means the next day), "parson"=day after
   tomorrow, weekday names = the next such day. "2 baje" with no subah/dopahar/shaam/raat => time "14:00" as best guess
   but ambiguousTime=true. Homework with only a day => time null. Return [] if nothing was announced.
Each line starts with [t=SECONDS]; copy that number into t for the line where the term or task appears.`,
      `Subject: ${body.subject}\n\nTranscript:\n${transcriptForLLM(body.segments)}`,
    );

    // Light sanity checks on what the model returned.
    // Calendar maths in code: "kal", "parson", "Monday tak" are resolved from the lecture date,
    // overriding the model's date when the teacher's own words contain a relative day.
    const okDate = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
    const okTime = (s: string | null) => (s && /^\d{2}:\d{2}$/.test(s) ? s : null);
    out.tasks = out.tasks.map((t) => {
      const date = resolveRelativeDate(t.dueText, d) ?? okDate(t.date);
      return { ...t, date, time: date ? okTime(t.time) : null };
    });
    return NextResponse.json(out);
  } catch (e) {
    return handleError(e);
  }
}
