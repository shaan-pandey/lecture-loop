export type Screen = "home" | "lectures" | "tasks" | "live" | "notes" | "ask";
export type NavTab = "home" | "lectures" | "ask" | "tasks";

/** One transcribed chunk, kept exactly as spoken (code-mixed, never force-translated). */
export interface Segment {
  id: string;
  t: number; // seconds from lecture start
  text: string;
  unclear?: boolean; // audio too poor to transcribe: shown as [unclear]
  edited?: boolean; // user corrected a word
}

export interface Term {
  term: string;
  explanation: string; // two lines, in the user's language
  t?: number; // timestamp where the teacher used it
}

export interface Task {
  id: string;
  kind: "test" | "homework";
  title: string;
  dueISO: string | null; // resolved date-time (local, no zone) or null if unknown
  dueText: string; // what the teacher said, e.g. "kal 2 baje"
  ambiguousTime: boolean; // e.g. "2 baje" with no AM/PM (resolved automatically)
  status: "pending" | "confirmed" | "discarded";
  t?: number;
}

export interface CornellNotes {
  questions: string[]; // left column: key questions / cues
  bullets: string[]; // right column: main notes
  summary: string[]; // bottom: three-line summary
}

export interface QuizQuestion {
  q: string;
  options: string[]; // 4 options, read out as A-D
  answerIndex: number;
  explanation: string; // one line
}

export interface Lecture {
  id: string;
  subject: string;
  startedAt: string; // ISO
  durationSec: number;
  segments: Segment[];
  status: "live" | "processing" | "ready" | "error";
  error?: string;
  notes?: {
    original: CornellNotes; // in the lecture's own mixed language
    translated?: CornellNotes; // in the user's reply language
    translatedLang?: string;
  };
  terms: Term[];
  tasks: Task[];
  quiz?: QuizQuestion[];
  demo?: boolean; // the bundled DBMS lecture: prepared answers and pre-recorded voice
}

/** Shape every API route returns on failure, so the UI can show a clear message. */
export interface ApiError {
  error: "key_not_set" | "rate_limited" | "bad_request" | "upstream_failed" | "invalid_output";
  message: string;
  provider?: string;
}
