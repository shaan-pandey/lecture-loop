// Pre-records every fixed line Bolu says about the preloaded DBMS lecture, once.
// The app then plays these files instead of calling the API, so they cost no credits.
//
//   npm run demo:audio             record missing lines with the current voice provider
//   npm run demo:audio -- --force  re-record every line (e.g. after switching to ElevenLabs)
//
// Uses TTS_PROVIDER (default elevenlabs, needs ELEVENLABS_API_KEY; or sarvam, needs SARVAM_API_KEY).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ASK_LANGUAGE, phrases } from "../lib/phrases.ts";
import { LANGUAGES, voiceLangFor } from "../lib/languages.ts";
import { ELEVENLABS_LANG, ELEVENLABS_MODEL, elevenLabsVoice, TTS_PACE, TTS_SAMPLE_RATE, voiceFor } from "../lib/voices.ts";
import { audioKey } from "../lib/audioKey.ts";

const ROOT = decodeURIComponent(new URL("..", import.meta.url).pathname);
const OUT = `${ROOT}public/demo-audio`;
const MANIFEST = `${ROOT}lib/demoAudioManifest.json`;

function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    const p = ROOT + f;
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

interface Line {
  lang: string;
  text: string;
}

interface DemoQuiz {
  q: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

function demoLines(): Line[] {
  const demo = JSON.parse(readFileSync(`${ROOT}data/demo-lecture.json`, "utf8"));
  const lang = "hi-IN"; // the demo lecture is Hinglish
  const p = phrases(lang);
  const lines: Line[] = [];
  const add = (text: string, l = lang) => lines.push({ lang: voiceLangFor(l), text });

  // First launch
  add(ASK_LANGUAGE);
  for (const l of LANGUAGES.filter((x) => x.top)) add(phrases(l.code).langSet, l.code);

  // Home voice replies
  [p.whichSubject, p.notUnderstood, p.pickBelow].forEach((t) => add(t));
  ["DBMS", "Physics", "Chemistry", "Maths", "Biology"].forEach((s) => add(p.started(s)));

  // Quiz: questions (the first with the intro), replay, feedback, scores
  (demo.quiz as DemoQuiz[]).forEach((q, i) => {
    const opts = q.options.map((o, j) => `${"ABCD"[j]}: ${o}.`).join(" ");
    add(`${i === 0 ? p.quizIntro + " " : ""}${i + 1}. ${q.q} ${opts}`);
    add(`${q.q} ${opts}`);
    add(`${p.correct} ${q.explanation}`);
    add(`${p.wrong(q.options[q.answerIndex])} ${q.explanation}`);
  });
  for (let g = 0; g <= demo.quiz.length; g++) add(p.score(g, demo.quiz.length));

  // Doubts answered in demo mode
  demo.doubts.forEach((d: { answer: string }) => add(d.answer));
  add(demo.notFromClass);

  const seen = new Set<string>();
  return lines.filter((l) => {
    const k = audioKey(l.lang, l.text);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

async function elevenLabs(line: Line, key: string): Promise<Buffer> {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${elevenLabsVoice()}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text: line.text,
      model_id: process.env.TTS_MODEL || ELEVENLABS_MODEL,
      language_code: ELEVENLABS_LANG[line.lang] ?? "hi",
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

async function sarvam(line: Line, key: string): Promise<Buffer> {
  const v = voiceFor(line.lang);
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text: line.text,
      target_language_code: line.lang,
      speaker: v.speaker,
      model: v.model,
      pace: TTS_PACE,
      speech_sample_rate: TTS_SAMPLE_RATE,
      output_audio_codec: "mp3",
    }),
  });
  if (!res.ok) throw new Error(`Sarvam ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { audios: string[] };
  return Buffer.concat(json.audios.map((a) => Buffer.from(a, "base64")));
}

async function main() {
  loadEnv();
  const provider = process.env.TTS_PROVIDER || "elevenlabs";
  const envVar = provider === "sarvam" ? "SARVAM_API_KEY" : "ELEVENLABS_API_KEY";
  const key = process.env[envVar];
  const force = process.argv.includes("--force");
  const lines = demoLines();
  mkdirSync(OUT, { recursive: true });
  const todo = lines.filter((l) => force || !existsSync(`${OUT}/${audioKey(l.lang, l.text)}.mp3`));
  const chars = todo.reduce((n, l) => n + l.text.length, 0);
  const cost = provider === "sarvam" ? `about Rs ${((chars / 1000) * 2).toFixed(2)}` : `about $${((chars / 1000) * 0.04).toFixed(2)}`;
  console.log(`${lines.length} lines, ${todo.length} to record with ${provider} (${chars} characters, ${cost})`);
  if (process.argv.includes("--dry")) return;
  if (todo.length && !key) throw new Error(`${envVar} is not set (.env.local or .env)`);
  for (const [i, l] of todo.entries()) {
    const k = audioKey(l.lang, l.text);
    writeFileSync(`${OUT}/${k}.mp3`, provider === "sarvam" ? await sarvam(l, key!) : await elevenLabs(l, key!));
    console.log(`  ${i + 1}/${todo.length} ${k} ${l.lang} ${l.text.slice(0, 60)}`);
  }
  const keys = lines.map((l) => audioKey(l.lang, l.text)).filter((k) => existsSync(`${OUT}/${k}.mp3`)).sort();
  writeFileSync(MANIFEST, JSON.stringify(keys) + "\n");
  console.log(`Manifest: ${keys.length} recorded lines -> lib/demoAudioManifest.json`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
