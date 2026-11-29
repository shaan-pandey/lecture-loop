import raw from "@/data/demo-lecture.json";
import type { CornellNotes, Lecture, Task } from "./types";
import { uid } from "./id";
import { guessMeridiem } from "./calendar";

// The DBMS lecture from data/demo-lecture.json, preloaded as the student's most recent recorded
// class (today at 10:00, or yesterday if that hasn't finished yet). Relative deadlines
// ("kal 2 baje", "Monday tak") resolve against that date. Its doubts, translations and voice
// lines are prepared in advance, so it works fully without API keys.

export const DEMO_ID = "demo_dbms_normalization";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function localISO(d: Date, withTime = true): string {
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
}

function resolveDue(start: Date, t: (typeof raw.tasks)[number]): string | null {
  const d = new Date(start);
  if ("dayOffset" in t && typeof t.dayOffset === "number") d.setDate(d.getDate() + t.dayOffset);
  if ("weekday" in t && typeof t.weekday === "number") {
    const diff = (t.weekday - d.getDay() + 7) % 7 || 7; // next occurrence, never today
    d.setDate(d.getDate() + diff);
  }
  if (t.time) {
    const [h, m] = t.time.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    return localISO(d);
  }
  return localISO(d, false);
}

export interface DemoDoubt {
  keywords: string[];
  t: number;
  answer: string;
}

export const demoDoubts: DemoDoubt[] = raw.doubts;
export const demoNotFromClass: string = raw.notFromClass;
export const demoTranslations: Record<string, CornellNotes> = raw.notes.translations;

export function buildDemoLecture(): Lecture {
  const start = new Date();
  start.setHours(raw.startHour, 0, 0, 0);
  if (start.getTime() + raw.durationSec * 1000 > Date.now()) start.setDate(start.getDate() - 1);
  const tasks: Task[] = raw.tasks.map((t) => ({
    id: uid("task_"),
    kind: t.kind as Task["kind"],
    title: t.title,
    dueText: t.dueText,
    dueISO: t.ambiguousTime ? guessMeridiem(resolveDue(start, t)!) : resolveDue(start, t),
    ambiguousTime: false,
    status: "confirmed",
    t: t.t,
  }));
  return {
    id: DEMO_ID,
    subject: `${raw.subject}: ${raw.title}`,
    startedAt: start.toISOString(),
    durationSec: raw.durationSec,
    segments: raw.segments.map((s, i) => ({ id: `seg_${i}`, t: s.t, text: s.text, unclear: "unclear" in s ? s.unclear : undefined })),
    status: "ready",
    notes: { original: raw.notes.original },
    terms: raw.terms,
    tasks,
    quiz: raw.quiz,
    demo: true,
  };
}
