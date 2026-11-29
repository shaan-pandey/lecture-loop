import { NextResponse } from "next/server";
import { transcribe } from "ai";
import { getSTT } from "@/lib/ai/providers";
import { fail, handleError, rateLimited } from "@/lib/ai/http";
import { LANGUAGES } from "@/lib/languages";

export const maxDuration = 30;

const MAX_BYTES = 3_000_000; // ~90 s of 16 kHz WAV; chunks are <= 25 s

// Speech-to-text for one audio chunk (live class) or one utterance (voice command).
// Body: multipart form with `audio` (WAV) and optional `lang` (BCP-47 hint).
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const form = await req.formData().catch(() => null);
    if (!form) return fail(400, { error: "bad_request", message: "Send audio as multipart form data." });
    const audio = form.get("audio");
    if (!(audio instanceof Blob) || audio.size === 0) {
      return fail(400, { error: "bad_request", message: "No audio received." });
    }
    if (audio.size > MAX_BYTES) return fail(400, { error: "bad_request", message: "Audio chunk too long." });
    const langRaw = String(form.get("lang") ?? "");
    const lang = LANGUAGES.some((l) => l.code === langRaw) ? langRaw : null;

    const result = await transcribe({
      model: getSTT(lang),
      audio: new Uint8Array(await audio.arrayBuffer()),
      maxRetries: 1,
    });
    return NextResponse.json({
      text: result.text.trim(),
      language: result.language ?? lang,
      segments: result.segments.map((s) => ({ text: s.text, start: s.startSecond, end: s.endSecond })),
    });
  } catch (e) {
    return handleError(e);
  }
}
