"use client";

import { useCallback, useRef, useState } from "react";
import { api, loadStatus } from "../api";
import { micErrorMessage, Recorder, type Chunk } from "../audio/recorder";
import { stopSpeaking } from "../audio/speak";

export type VoiceState = "idle" | "listening" | "thinking";

export type Heard =
  | { ok: true; text: string; language: string | null }
  | { ok: false; reason: "no-speech" | "key" | "mic" | "net" | "cancelled"; message: string };

/**
 * One-shot listening for commands, answers and doubts: tap -> speak -> auto-stop on silence
 * -> speech-to-text. Every caller also offers buttons, so voice is never the only way.
 */
export function useVoice() {
  const [state, setState] = useState<VoiceState>("idle");
  const [level, setLevel] = useState(0);
  const rec = useRef<Recorder | null>(null);
  const cancelled = useRef(false);

  const cancel = useCallback(() => {
    cancelled.current = true;
    rec.current?.stop();
  }, []);

  const listen = useCallback(async (lang: string | null, maxSec = 15): Promise<Heard> => {
    stopSpeaking();
    const status = await loadStatus();
    if (status && !status.stt.ready) {
      return { ok: false, reason: "key", message: `Voice input is off: key not set (${status.stt.envVar}). Use the buttons instead.` };
    }
    cancelled.current = false;
    setState("listening");
    const chunk = await new Promise<Chunk | null | Error>((resolve) => {
      let got: Chunk | null = null;
      const r = new Recorder({
        mode: "utterance",
        maxChunkSec: maxSec,
        onChunk: (c) => (got = c),
        onLevel: (lv) => setLevel(lv),
        onEnd: () => resolve(got),
      });
      rec.current = r;
      r.start().catch((e) => resolve(e as Error));
    });
    rec.current = null;
    setLevel(0);
    if (chunk instanceof Error) {
      setState("idle");
      return { ok: false, reason: "mic", message: micErrorMessage(chunk) };
    }
    if (cancelled.current) {
      setState("idle");
      return { ok: false, reason: "cancelled", message: "" };
    }
    if (!chunk) {
      setState("idle");
      return { ok: false, reason: "no-speech", message: "I didn't hear anything." };
    }
    setState("thinking");
    const form = new FormData();
    form.append("audio", chunk.wav, "utterance.wav");
    if (lang) form.append("lang", lang);
    const r = await api<{ text: string; language: string | null }>("/api/transcribe", form);
    setState("idle");
    if (!r.ok) return { ok: false, reason: r.error.error === "key_not_set" ? "key" : "net", message: r.error.message };
    if (!r.data.text) return { ok: false, reason: "no-speech", message: "I couldn't make out the words." };
    return { ok: true, text: r.data.text, language: r.data.language };
  }, []);

  return { state, level, listen, cancel, setState };
}
