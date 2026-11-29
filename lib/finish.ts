"use client";

import { api } from "./api";
import { localISO } from "./demo";
import { uid } from "./id";
import { guessMeridiem } from "./calendar";
import type { LectureAnalysis } from "./ai/schemas";
import type { Lecture, Task } from "./types";

/**
 * After "Stop notes": send the transcript to /api/notes and fill in notes, terms and tasks.
 * Failures (no key, offline) leave the transcript intact with a clear message.
 */
export async function processLecture(
  lecture: Lecture,
  lang: string,
  update: (id: string, fn: (l: Lecture) => Lecture) => void,
) {
  const segments = lecture.segments.filter((s) => s.text.trim());
  if (segments.filter((s) => !s.unclear).length === 0) {
    update(lecture.id, (l) => ({ ...l, status: "error", error: "Nothing was transcribed in this class, so there are no notes." }));
    return;
  }
  const r = await api<LectureAnalysis>("/api/notes", {
    mode: "generate",
    subject: lecture.subject,
    lectureDate: localISO(new Date(lecture.startedAt)),
    lang,
    segments: segments.map(({ t, text, unclear }) => ({ t, text, unclear })),
  });
  if (!r.ok) {
    const extra = r.error.error === "key_not_set" ? " Your transcript is saved in the Transcript tab." : "";
    update(lecture.id, (l) => ({ ...l, status: "error", error: r.error.message + extra }));
    return;
  }
  const a = r.data;
  const tasks: Task[] = a.tasks.map((t) => ({
    id: uid("task_"),
    kind: t.kind,
    title: t.title,
    dueText: t.dueText,
    dueISO: t.date ? (t.time ? (t.ambiguousTime ? guessMeridiem(`${t.date}T${t.time}`) : `${t.date}T${t.time}`) : t.date) : null,
    ambiguousTime: false,
    status: "confirmed", // added to the calendar straight away
    t: t.t ?? undefined,
  }));
  update(lecture.id, (l) => ({
    ...l,
    status: "ready",
    error: undefined,
    notes: { original: a.notes },
    terms: a.terms.map((t) => ({ term: t.term, explanation: t.explanation, t: t.t ?? undefined })),
    tasks,
  }));
}
