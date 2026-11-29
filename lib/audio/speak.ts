"use client";

// Spoken replies. Uses the server TTS provider (ElevenLabs by default) when its key is set,
// otherwise falls back to the browser's built-in voice so the app still talks without keys.

import { loadStatus } from "../api";
import { voiceLangFor } from "../languages";
import { audioKey } from "../audioKey";
import recorded from "../demoAudioManifest.json";

// Demo lines recorded once by `npm run demo:audio` (public/demo-audio/*.mp3). Playing these
// instead of calling the TTS API keeps the demo free of credits and works without a key.
const RECORDED = new Set<string>(recorded as string[]);

let current: HTMLAudioElement | null = null;
let cancelCurrent: (() => void) | null = null;
const cache = new Map<string, string>(); // "lang|text" -> object URL, so fixed prompts cost once

export function stopSpeaking() {
  cancelCurrent?.();
  cancelCurrent = null;
  if (current) {
    current.pause();
    current = null;
  }
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

async function serverAudio(text: string, lang: string): Promise<string | null> {
  const key = `${lang}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch("/api/speak", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 1800), lang }),
    });
    if (!res.ok) return null;
    const url = URL.createObjectURL(await res.blob());
    if (text.length < 200) cache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function play(url: string): Promise<void> {
  return new Promise((resolve) => {
    const a = new Audio(url);
    current = a;
    cancelCurrent = () => resolve();
    a.onended = () => resolve();
    a.onerror = () => resolve();
    a.play().catch(() => resolve());
  });
}

function browserVoice(text: string, lang: string): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const voices = synth.getVoices();
    u.voice = voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2))) ?? null;
    u.rate = 1;
    const done = () => resolve();
    u.onend = done;
    u.onerror = done;
    cancelCurrent = done;
    // Chrome sometimes never fires onend; don't let a reply block the flow forever.
    setTimeout(done, Math.min(20000, 2500 + text.length * 90));
    synth.speak(u);
  });
}

/** Speak `text` in `lang`. Resolves when finished (or skipped). Never throws. */
export async function speak(text: string, lang: string): Promise<void> {
  stopSpeaking();
  if (!text.trim()) return;
  const vLang = voiceLangFor(lang);
  const key = audioKey(vLang, text);
  if (RECORDED.has(key)) return play(`/demo-audio/${key}.mp3`);
  const status = await loadStatus();
  if (status?.tts.ready) {
    const url = await serverAudio(text, vLang);
    if (url) return play(url);
  }
  return browserVoice(text, vLang);
}
