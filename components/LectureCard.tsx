"use client";

import type { Lecture } from "@/lib/types";
import Icon from "./Icon";

const PALETTE = [
  { bg: "bg-violet-soft", fg: "text-violet-dark" },
  { bg: "bg-leaf-soft", fg: "text-leaf-dark" },
  { bg: "bg-marigold-soft", fg: "text-marigold-ink" },
  { bg: "bg-[#E2F1FB]", fg: "text-sky-dark" },
];

export function subjectColor(subject: string) {
  let h = 0;
  for (const c of subject.split(":")[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function lectureMeta(l: Lecture): string {
  const d = new Date(l.startedAt);
  const today = new Date();
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  const day =
    d.toDateString() === today.toDateString()
      ? `Today, ${d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
      : d.toDateString() === y.toDateString()
        ? "Yesterday"
        : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  return `${day} · ${Math.max(1, Math.round(l.durationSec / 60))} min`;
}

/** One lecture: a row on phones (`row`), a tile in the desktop grid. */
export default function LectureCard({ lecture, onOpen, row }: { lecture: Lecture; onOpen: () => void; row?: boolean }) {
  const c = subjectColor(lecture.subject);
  const tests = lecture.tasks.filter((t) => t.kind === "test").length;
  const hw = lecture.tasks.filter((t) => t.kind === "homework").length;
  const status =
    lecture.status === "live" ? (
      <span className="chip bg-rose-soft text-rose-dark">● Live</span>
    ) : lecture.status === "processing" ? (
      <span className="chip chip-violet">Making notes…</span>
    ) : lecture.status === "error" ? (
      <span className="chip bg-track text-slate">Transcript only</span>
    ) : null;
  const chips = (
    <div className="flex flex-wrap gap-1.5">
      {status}
      {lecture.terms.length > 0 && <span className="chip chip-marigold normal-case tracking-normal">{lecture.terms.length} terms</span>}
      {tests > 0 && <span className="chip chip-marigold normal-case tracking-normal">{tests} test</span>}
      {hw > 0 && <span className="chip chip-marigold normal-case tracking-normal">{hw} homework</span>}
    </div>
  );
  const tile = (
    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${c.bg} ${c.fg}`}>
      <Icon glyph="book" size={26} />
    </span>
  );
  if (row) {
    return (
      <button onClick={onOpen} className="card flex w-full items-center gap-3 p-3 text-left">
        {tile}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-extrabold">{lecture.subject}</span>
          <span className="block text-[13px] font-semibold text-slate">{lectureMeta(lecture)}</span>
        </span>
        {status}
        <Icon glyph="chevron" size={20} className="text-muted" />
      </button>
    );
  }
  return (
    <button onClick={onOpen} className="card flex w-full flex-col gap-2.5 p-[18px] text-left">
      {tile}
      <span className="text-lg font-extrabold leading-tight">{lecture.subject}</span>
      <span className="text-sm font-semibold text-slate">{lectureMeta(lecture)}</span>
      {chips}
    </button>
  );
}
