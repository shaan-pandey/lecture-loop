import { generateSpeech } from "ai";
import { z } from "zod";
import { getTTS } from "@/lib/ai/providers";
import { fail, handleError, rateLimited } from "@/lib/ai/http";
import { voiceLangFor } from "@/lib/languages";

export const maxDuration = 30;

const Body = z.object({ text: z.string().min(1).max(2000), lang: z.string().default("hi-IN") });

// Text-to-speech for spoken replies. Returns raw audio (mp3) so the browser can play it directly.
export async function POST(req: Request) {
  const limited = rateLimited(req);
  if (limited) return limited;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, { error: "bad_request", message: "Send { text, lang }." });
    const lang = voiceLangFor(parsed.data.lang);
    const { model, voice, providerOptions } = getTTS(lang);
    const { audio } = await generateSpeech({ model, voice, providerOptions, text: parsed.data.text, maxRetries: 1 });
    return new Response(Buffer.from(audio.uint8Array), {
      headers: { "content-type": audio.mediaType || "audio/mpeg", "cache-control": "private, max-age=86400" },
    });
  } catch (e) {
    return handleError(e);
  }
}
