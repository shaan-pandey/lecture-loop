"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { getLanguage } from "@/lib/languages";
import { demoTranslations } from "@/lib/demo";
import { fmtClock } from "@/lib/id";
import type { CornellNotes, Lecture, Task } from "@/lib/types";
import Shell from "./Shell";
import TopBar from "./TopBar";
import TaskCard from "./TaskCard";
import Transcript, { editWord } from "./Transcript";
import Bolu from "./Bolu";
import Icon from "./Icon";
import { lectureMeta } from "./LectureCard";
import { scriptFont } from "./LanguagePicker";

type Tab = "notes" | "terms" | "tasks" | "transcript";

export default function NotesScreen({ lecture }: { lecture: Lecture }) {
  const { go, updateLecture, replyLang } = useStore();
  const [tab, setTab] = useState<Tab>("notes");
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const lang = getLanguage(replyLang);
  const subject = lecture.subject.split(":")[0];
  const [course, ...rest] = lecture.subject.split(":");
  const title = rest.join(":").trim() || course;

  function translatedNotes(): CornellNotes | null {
    if (lecture.demo && demoTranslations[lang.code]) return demoTranslations[lang.code];
    if (lecture.notes?.translated && lecture.notes.translatedLang === lang.code) return lecture.notes.translated;
    return null;
  }

  async function translate() {
    if (!lecture.notes) return;
    setBusy(true);
    setErr(null);
    const r = await api<{ notes: CornellNotes }>("/api/notes", { mode: "translate", notes: lecture.notes.original, lang: lang.code });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    updateLecture(lecture.id, (l) => ({ ...l, notes: { ...l.notes!, translated: r.data.notes, translatedLang: lang.code } }));
    setMine(true);
  }

  const shown = mine ? translatedNotes() : lecture.notes?.original;
  const updateTask = (id: string, patch: Partial<Task>) =>
    updateLecture(lecture.id, (l) => ({ ...l, tasks: l.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const onEdit = (seg: string, i: number, w: string) => updateLecture(lecture.id, (l) => ({ ...l, segments: editWord(l.segments, seg, i, w) }));

  const tabs: { id: Tab; label: string; badge?: number; desktop?: boolean }[] = [
    { id: "notes", label: "Notes", desktop: true },
    { id: "terms", label: "Terms", badge: lecture.terms.length || undefined, desktop: true },
    { id: "tasks", label: "Tasks", badge: lecture.tasks.filter((t) => t.status === "confirmed").length || undefined, desktop: true },
    { id: "transcript", label: "Transcript" },
  ];

  const langToggle = lecture.notes && (
    <div className="inline-flex gap-1 rounded-[14px] bg-track p-[3px]">
      <button onClick={() => setMine(false)} className={`rounded-[11px] px-3.5 py-1.5 text-sm ${!mine ? "bg-white font-black shadow-[0_2px_0_#D9D4EA]" : "font-extrabold text-slate"}`}>
        As spoken
      </button>
      <button
        onClick={() => (translatedNotes() ? setMine(true) : translate())}
        style={{ fontFamily: scriptFont(lang.code) }}
        className={`rounded-[11px] px-3.5 py-1.5 text-sm ${mine ? "bg-white font-black shadow-[0_2px_0_#D9D4EA]" : "font-extrabold text-slate"}`}
      >
        {busy ? "Translating…" : lang.native}
      </button>
    </div>
  );

  const status = (
    <>
      {lecture.status === "processing" && (
        <div className="card-flat flex items-center gap-3 p-3">
          <Bolu pose="think" size={56} className="bob" decorative />
          <div>
            <div className="font-extrabold">Making notes from the class…</div>
            <div className="text-sm font-semibold text-slate">Cornell notes, terms and deadlines. About 20 seconds.</div>
          </div>
        </div>
      )}
      {lecture.status === "error" && (
        <div className="flex items-center gap-3 rounded-[20px] border-2 border-rose/30 bg-rose-soft p-3 text-sm font-bold text-rose-dark">
          <Bolu pose="oops" size={52} decorative />
          {lecture.error}
        </div>
      )}
      {err && <p className="rounded-xl bg-marigold-wash p-2.5 text-sm font-bold text-marigold-ink">{err}</p>}
    </>
  );

  const body = (
    <>
      {tab === "notes" &&
        (shown ? (
          <Cornell notes={shown} terms={lecture.terms.map((t) => t.term)} />
        ) : (
          lecture.status === "ready" && <p className="text-sm font-semibold text-slate">No notes yet.</p>
        ))}
      {tab === "terms" && (
        <div className="grid gap-3 md:grid-cols-2">
          {lecture.terms.length === 0 && <p className="text-sm font-semibold text-slate">No unexplained terms in this class.</p>}
          {lecture.terms.map((t) => (
            <div key={t.term} className="rounded-[20px] border-2 border-marigold-line bg-marigold-wash p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold">{t.term}</h3>
                {t.t != null && <span className="ts">{fmtClock(t.t)}</span>}
              </div>
              <p className="mt-1 whitespace-pre-line text-[15px] font-semibold leading-relaxed text-[#4A4460]">{t.explanation}</p>
            </div>
          ))}
        </div>
      )}
      {tab === "tasks" && (
        <div className="grid gap-3 md:grid-cols-2">
          {lecture.tasks.length === 0 && <p className="text-sm font-semibold text-slate">No tests or homework announced.</p>}
          {lecture.tasks.map((t) => (
            <TaskCard key={t.id} task={t} subject={subject} onChange={(p) => updateTask(t.id, p)} />
          ))}
        </div>
      )}
      {tab === "transcript" && (
        <div className="card-flat p-4">
          <Transcript segments={lecture.segments} onEdit={onEdit} />
        </div>
      )}
    </>
  );

  const rail = (
    <section className="card-flat sticky top-8 flex max-h-[calc(100dvh-4rem)] flex-col gap-3 p-[18px]">
      <div className="flex items-center justify-between">
        <h2 className="label">Transcript</h2>
        <span className="text-[13px] font-bold text-slate">{lecture.segments.length} lines · click to fix</span>
      </div>
      <div className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
        <Transcript segments={lecture.segments} onEdit={onEdit} size="sm" />
      </div>
      <button onClick={() => go("ask", lecture.id, "doubt")} className="btn btn-primary btn-sm">
        <Icon glyph="mic" size={18} /> Ask about this lecture
      </button>
    </section>
  );

  return (
    <Shell
      nav="lectures"
      tabs={false}
      rail={rail}
      header={<TopBar className="lg:hidden" title={subject + (title !== course ? ` · ${title.split(":")[0]}` : "")} sub={lectureMeta(lecture)} onBack={() => go("lectures")} />}
    >
      <div className="flex flex-col gap-4 pb-24 lg:gap-5 lg:pb-0">
        {/* Desktop heading */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
          <div>
            <p className="text-sm font-bold text-slate">
              <button onClick={() => go("lectures")} className="font-extrabold text-violet-dark hover:underline">
                Lectures
              </button>{" "}
              / {course}
            </p>
            <h1 className="font-display text-[36px] font-extrabold leading-tight">{title}</h1>
            <p className="text-[15px] font-semibold text-slate">{lectureMeta(lecture)}</p>
          </div>
          <div className="flex gap-2.5">
            <button onClick={() => go("ask", lecture.id, "quiz")} className="btn btn-secondary btn-sm">
              <Icon glyph="bulb" size={18} /> Quiz me
            </button>
            <button onClick={() => go("ask", lecture.id, "doubt")} className="btn btn-primary btn-sm">
              <Icon glyph="mic" size={18} /> Ask a doubt
            </button>
          </div>
        </div>

        {/* Tabs: segmented on phones, underlined on desktop */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-track p-1 lg:hidden" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex h-10 items-center justify-center gap-1 rounded-xl text-[13px] ${tab === t.id ? "bg-white font-black text-violet-dark shadow-[0_2px_0_#D9D4EA]" : "font-extrabold text-slate"}`}
            >
              {t.label}
              {t.badge ? <span className="count !min-w-0 !px-1.5 !text-[11px]">{t.badge}</span> : null}
            </button>
          ))}
        </div>
        <div className="hidden flex-wrap items-center justify-between gap-3 border-b-2 border-line lg:flex">
          <div className="flex gap-6" role="tablist">
            {tabs
              .filter((t) => t.desktop)
              .map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`-mb-[2px] flex items-center gap-1.5 px-0.5 py-2.5 text-base ${tab === t.id ? "border-b-4 border-violet font-black text-violet-dark" : "font-extrabold text-slate"}`}
                >
                  {t.label}
                  {t.badge ? <span className="count">{t.badge}</span> : null}
                </button>
              ))}
          </div>
          <div className="mb-2">{tab === "notes" && langToggle}</div>
        </div>
        {tab === "notes" && <div className="lg:hidden">{langToggle}</div>}

        {status}
        {body}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2.5 border-t-2 border-line bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <button onClick={() => go("ask", lecture.id, "doubt")} className="btn btn-primary flex-1 whitespace-nowrap px-3 text-sm tracking-[0.04em]">
          <Icon glyph="mic" size={18} /> Ask a doubt
        </button>
        <button onClick={() => go("ask", lecture.id, "quiz")} className="btn btn-secondary flex-1 whitespace-nowrap px-3 text-sm tracking-[0.04em]">
          Quiz me
        </button>
      </div>

    </Shell>
  );
}

function Cornell({ notes, terms }: { notes: CornellNotes; terms: string[] }) {
  return (
    <article className="card overflow-hidden rounded-[24px] lg:rounded-[28px]">
      <div className="grid grid-cols-[38%_1fr] md:grid-cols-[minmax(220px,30%)_1fr]">
        <aside className="flex flex-col gap-2.5 border-r-2 border-line bg-[#FAF9FF] px-3 py-3.5 md:gap-3.5 md:px-5 md:py-5">
          <h4 className="text-[11px] font-black uppercase tracking-[0.1em] text-slate md:text-xs">Key questions</h4>
          {notes.questions.map((q, i) => (
            <p key={i} className="text-sm font-extrabold leading-snug text-violet-dark md:text-base">
              {q}
            </p>
          ))}
          {terms.length > 0 && (
            <>
              <h4 className="mt-1 text-[11px] font-black uppercase tracking-[0.1em] text-slate md:text-xs">Terms</h4>
              <div className="flex flex-wrap gap-1.5">
                {terms.map((t) => (
                  <span key={t} className="rounded-lg bg-marigold-soft px-2 py-0.5 text-[13px] font-extrabold text-marigold-ink md:text-sm">
                    {t}
                  </span>
                ))}
              </div>
            </>
          )}
        </aside>
        <section className="flex flex-col gap-2 px-3 py-3.5 md:gap-3 md:px-6 md:py-5">
          <h4 className="text-[11px] font-black uppercase tracking-[0.1em] text-slate md:text-xs">Notes</h4>
          <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm font-semibold leading-snug md:gap-2.5 md:text-[17px] md:leading-normal">
            {notes.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </section>
      </div>
      <footer className="flex flex-col gap-1 border-t-2 border-line bg-violet-tint px-3 py-3.5 md:px-6 md:py-[18px]">
        <h4 className="text-[11px] font-black uppercase tracking-[0.1em] text-violet-dark md:text-xs">Summary</h4>
        {notes.summary.map((s, i) => (
          <p key={i} className="text-sm font-bold leading-snug md:text-[17px]">
            {s}
          </p>
        ))}
      </footer>
    </article>
  );
}
