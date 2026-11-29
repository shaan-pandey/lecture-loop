import { NextResponse } from "next/server";
import { z } from "zod";
import { structured } from "@/lib/ai/llm";
import { fail, handleError, rateLimited } from "@/lib/ai/http";

export const maxDuration = 30;

const Body = z.object({ text: z.string().min(1).max(500), context: z.enum(["home", "confirm", "ampm"]).default("home") });

const Result = z.object({
  intent: z.enum(["start_class", "stop_class", "yes", "no", "am", "pm", "quiz", "unknown"]),
  subject: z.string().nullable().describe("School/college subject name in English Title Case, e.g. Physics. null if none."),
  confidence: z.number().min(0).max(1),
  normalized: z.string().describe("What the user most likely meant, as a short English command, e.g. 'Start Physics notes'"),
});

// LLM fallback for voice commands the keyword matcher couldn't understand
// (misheard words, unusual phrasing, other Indian languages).
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, { error: "bad_request", message: "Send { text, context }." });
    const { text, context } = parsed.data;
    const out = await structured(
      Result,
      `You classify short voice commands from Indian college students for a lecture-notes app.
Speech may be code-mixed (Hinglish, Tanglish, etc.), in any Indian script, and may contain speech-recognition errors
(e.g. "fizix" = Physics, "kemistri" = Chemistry). Context "${context}":
- home: start_class (start notes/class for a subject), stop_class, quiz, or unknown.
- confirm: yes or no (e.g. haan/theek hai/kar do = yes; nahi/mat/rehne do = no).
- ampm: am (morning/subah/raat) or pm (afternoon/evening/dopahar/shaam), or yes/no.
Use low confidence when guessing.`,
      `Utterance: """${text}"""`,
    );
    return NextResponse.json(out);
  } catch (e) {
    return handleError(e);
  }
}
