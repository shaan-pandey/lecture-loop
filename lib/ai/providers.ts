import "server-only";

// One place that decides which AI provider powers each capability.
// Defaults: Sarvam transcribes (transcript only), OpenAI does all the thinking, ElevenLabs speaks.
// Swap providers with env vars only, e.g. LLM_PROVIDER=sarvam or TTS_PROVIDER=sarvam.
//   llm -> notes, terms, tasks, doubts, quiz, command fallback   (default: openai)
//   stt -> speech-to-text for live class chunks and voice commands (default: sarvam)
//   tts -> Bolu's spoken replies                                  (default: elevenlabs)

import type { LanguageModel, SpeechModel, TranscriptionModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createElevenLabs } from "@ai-sdk/elevenlabs";
import { createSarvam } from "sarvam-ai-sdk";
import { ELEVENLABS_LANG, elevenLabsVoice, TTS_PACE, TTS_SAMPLE_RATE, voiceFor } from "../voices";

export type Capability = "llm" | "stt" | "tts";
type ProviderName = "openai" | "sarvam" | "elevenlabs" | "browser";

const KEY_ENV: Record<Exclude<ProviderName, "browser">, string> = {
  openai: "OPENAI_API_KEY",
  sarvam: "SARVAM_API_KEY",
  elevenlabs: "ELEVENLABS_API_KEY",
};

const DEFAULTS: Record<Capability, { provider: ProviderName; model: Record<string, string> }> = {
  llm: { provider: "openai", model: { openai: "gpt-6.1-terra", sarvam: "sarvam-105b" } },
  stt: { provider: "sarvam", model: { openai: "gpt-4o-transcribe", sarvam: "saaras:v4" } },
  tts: { provider: "elevenlabs", model: { elevenlabs: "eleven_v4_turbo", openai: "gpt-4o-mini-tts", sarvam: "bulbul:v4-flash" } },
};

/** Thrown when the provider for a capability has no API key. Routes turn it into a clean 503. */
export class KeyNotSetError extends Error {
  constructor(
    public capability: Capability,
    public provider: string,
    public envVar: string,
  ) {
    super(`${envVar} is not set, so ${capability.toUpperCase()} (${provider}) is unavailable.`);
  }
}

function env(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

export function providerFor(cap: Capability): { provider: ProviderName; model: string } {
  const prefix = cap.toUpperCase();
  const provider = (env(`${prefix}_PROVIDER`) ?? DEFAULTS[cap].provider) as ProviderName;
  const model = env(`${prefix}_MODEL`) ?? DEFAULTS[cap].model[provider] ?? "";
  return { provider, model };
}

function keyFor(cap: Capability): string {
  const { provider } = providerFor(cap);
  if (provider === "browser") throw new KeyNotSetError(cap, provider, "TTS_PROVIDER=browser");
  const envVar = KEY_ENV[provider];
  if (!envVar) throw new KeyNotSetError(cap, provider, `${cap.toUpperCase()}_PROVIDER`);
  const key = env(envVar);
  if (!key) throw new KeyNotSetError(cap, provider, envVar);
  return key;
}

/** What the UI needs to know: which features will work right now. */
export function providerStatus() {
  const out = {} as Record<Capability, { provider: string; model: string; ready: boolean; envVar?: string }>;
  for (const cap of ["llm", "stt", "tts"] as Capability[]) {
    const { provider, model } = providerFor(cap);
    const envVar = provider === "browser" ? undefined : KEY_ENV[provider];
    out[cap] = { provider, model, ready: !!envVar && !!env(envVar), envVar };
  }
  return out;
}

export function getLLM(): LanguageModel {
  const key = keyFor("llm");
  const { provider, model } = providerFor("llm");
  if (provider === "sarvam") return createSarvam({ apiKey: key })(model, { reasoning_effort: "low" });
  if (provider === "openai") return createOpenAI({ apiKey: key })(model);
  throw new KeyNotSetError("llm", provider, "LLM_PROVIDER");
}

export function getSTT(langCode: string | null): TranscriptionModel {
  const key = keyFor("stt");
  const { provider, model } = providerFor("stt");
  if (provider === "sarvam") {
    // "unknown" = auto-detect. codemix keeps Hinglish/Tanglish as spoken, never translated.
    const lang = (langCode ?? "unknown") as Parameters<ReturnType<typeof createSarvam>["transcription"]>[1];
    // Transcript only: no translation, no summarising. Notes and everything else happen in the LLM.
    return createSarvam({ apiKey: key }).transcription(model, lang, { mode: "codemix", with_timestamps: true });
  }
  if (provider === "openai") return createOpenAI({ apiKey: key }).transcription(model);
  throw new KeyNotSetError("stt", provider, "STT_PROVIDER");
}

export function getTTS(langCode: string): {
  model: SpeechModel;
  voice?: string;
  providerOptions?: Record<string, Record<string, string | number | boolean | Record<string, number>>>;
} {
  const key = keyFor("tts");
  const { provider, model } = providerFor("tts");
  if (provider === "elevenlabs") {
    return {
      model: createElevenLabs({ apiKey: key }).speech(model),
      voice: elevenLabsVoice(),
      providerOptions: {
        elevenlabs: { languageCode: ELEVENLABS_LANG[langCode] ?? "hi", voiceSettings: { stability: 0.5, similarityBoost: 0.75 } },
      },
    };
  }
  if (provider === "sarvam") {
    const sarvam = createSarvam({ apiKey: key });
    const lang = langCode as Parameters<typeof sarvam.speech>[1];
    const v = voiceFor(langCode, model);
    return {
      model: sarvam.speech(v.model, lang, {
        speaker: v.speaker,
        output_audio_codec: "mp3",
        pace: TTS_PACE,
        speech_sample_rate: TTS_SAMPLE_RATE,
      }),
    };
  }
  return { model: createOpenAI({ apiKey: key }).speech(model), voice: "alloy" };
}
