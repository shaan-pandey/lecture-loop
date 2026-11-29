"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtClock, uid } from "@/lib/id";
import { micErrorMessage, Recorder, type Chunk } from "@/lib/audio/recorder";
import type { Lecture, Segment } from "@/lib/types";
import Bolu from "./Bolu";
import Icon from "./Icon";
import Transcript, { deadlineSegments, editWord } from "./Transcript";

interface SttResult {
  text: string;
  segments: { text: string; start: number; end: number }[];
}

interface Props {
  lecture: Lecture;
  onStop: (lectureId: string, durationSec: number, drained: Promise<void>) => void;
  isStopCommand?: (text: string) => boolean;
}

/** Focus mode: no app nav. Phone = stacked; desktop = header bar + transcript card + "picked up live" rail. */
export default function LiveClassScreen({ lecture, onStop, isStopCommand }: Props) {
  const { updateLecture, replyLang, go } = useStore();
  const [elapsed, setElapsed] = useState(lecture.durationSec);
  const [paused, setPaused] = useState(false);
  const [level, setLevel] = useState(0);
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const rec = useRef<Recorder | null>(null);
  const queue = useRef<Chunk[]>([]);
  const working = useRef(false);
  const stopped = useRef(false);
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;

  const flags = useMemo(() => deadlineSegments(lecture.segments), [lecture.segments]);
  const flagged = lecture.segments.filter((s) => flags.has(s.id));

  const addSegments = useCallback(
    (segs: Segment[]) => updateLecture(lecture.id, (l) => ({ ...l, segments: [...l.segments, ...segs].sort((a, b) => a.t - b.t) })),
    [lecture.id, updateLecture],
  );

  const stopClass = useCallback(() => {
    if (stopped.current) return;
    stopped.current = true;
    rec.current?.stop(); // flushes the last chunk into the queue
    // Resolves once every queued chunk is transcribed (or after 20 s / when offline).
    const drained = new Promise<void>((resolve) => {
      const started = Date.now();
      const check = () => {
        if ((!working.current && queue.current.length === 0) || Date.now() - started > 20000 || !navigator.onLine) resolve();
        else setTimeout(check, 300);
      };
      setTimeout(check, 300);
    });
    onStop(lecture.id, elapsedRef.current, drained);
  }, [lecture.id, onStop]);

  // Send chunks one at a time, in order. If the network drops, keep them and retry later.
  const pump = useCallback(async () => {
    if (working.current) return;
    working.current = true;
    while (queue.current.length) {
      const c = queue.current[0];
      setPending(queue.current.length);
      const form = new FormData();
      form.append("audio", c.wav, "chunk.wav");
      if (replyLang) form.append("lang", replyLang);
      const r = await api<SttResult>("/api/transcribe", form);
      if (!r.ok) {
        if (r.error.error === "key_not_set") {
          setError(`${r.error.message} Live transcription is off. You can type lines below.`);
          queue.current = [];
          break;
        }
        if (r.error.error === "upstream_failed" && !navigator.onLine) {
          setOffline(true); // keep the chunk; retry on the "online" event
          break;
        }
        addSegments([{ id: uid("seg_"), t: c.startSec, text: "[unclear]", unclear: true }]);
        queue.current.shift();
        continue;
      }
      queue.current.shift();
      setOffline(false);
      const { text, segments } = r.data;
      if (!text) {
        if (c.speechSec > 1.5) addSegments([{ id: uid("seg_"), t: c.startSec, text: "[unclear]", unclear: true }]);
        continue;
      }
      if (isStopCommand?.(text)) {
        stopClass();
        break;
      }
      addSegments(
        segments.length > 1
          ? segments.filter((s) => s.text.trim()).map((s) => ({ id: uid("seg_"), t: c.startSec + s.start, text: s.text.trim() }))
          : [{ id: uid("seg_"), t: c.startSec, text }],
      );
    }
    setPending(queue.current.length);
    working.current = false;
  }, [addSegments, replyLang, isStopCommand, stopClass]);

  useEffect(() => {
    let wake: { release: () => Promise<void> } | null = null;
    const base = elapsedRef.current; // resuming a live class: keep timestamps continuous
    const r = new Recorder({
      mode: "lecture",
      onChunk: (c) => {
        queue.current.push({ ...c, startSec: c.startSec + base, endSec: c.endSec + base });
        setPending(queue.current.length);
        pump();
      },
      onLevel: (lv) => setLevel(lv),
    });
    rec.current = r;
    r.start().catch((e) => setError(micErrorMessage(e)));
    // Keep the screen awake: a sleeping phone kills the mic.
    (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
      ?.request("screen")
      .then((w) => (wake = w))
      .catch(() => {});
    const online = () => pump();
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("online", online);
      r.stop();
      wake?.release().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  useEffect(() => {
    updateLecture(lecture.id, (l) => ({ ...l, durationSec: elapsed }));
  }, [elapsed, lecture.id, updateLecture]);

  const togglePause = useCallback(() => {
    setPaused((p) => {
      if (p) rec.current?.resume();
      else rec.current?.pause();
      return !p;
    });
  }, []);

  // Desktop shortcuts: Space pause/resume, Esc stop notes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePause();
      } else if (e.key === "Escape") stopClass();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePause, stopClass]);

  const timer = (
    <div className="flex h-9 items-center gap-2 rounded-full bg-rose-soft px-3 lg:h-10 lg:px-3.5" aria-label={`Recording time ${fmtClock(elapsed)}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${paused ? "bg-muted" : "blink bg-rose"}`} />
      <span className="font-mono text-[15px] font-extrabold text-rose-dark lg:text-base">{fmtClock(elapsed)}</span>
    </div>
  );

  const bars = [10, 22, 30, 16, 24, 8].map((h, i) => (
    <span key={i} className="w-1 rounded-sm bg-rose transition-all" style={{ height: paused ? 4 : Math.max(4, h * (0.35 + level)) }} />
  ));

  const typeLine = (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!manual.trim()) return;
        addSegments([{ id: uid("seg_"), t: elapsed, text: manual.trim(), edited: true }]);
        setManual("");
      }}
    >
      <label className="flex flex-1">
        <span className="sr-only">Type a line</span>
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Type a line (optional)" className="input h-11 flex-1 text-sm" />
      </label>
      <button className="btn btn-secondary btn-sm">Add</button>
    </form>
  );

  const alerts = (
    <>
      {error && (
        <div className="flex items-center gap-3 rounded-[20px] border-2 border-rose/30 bg-rose-soft p-3 text-sm font-bold text-rose-dark">
          <Bolu pose="oops" size={48} decorative />
          {error}
        </div>
      )}
      {offline && (
        <div className="rounded-[20px] border-2 border-marigold-line bg-marigold-wash p-3 text-sm font-bold text-marigold-ink">
          No internet. Still recording: {pending} part(s) saved, sent when you’re back online.
        </div>
      )}
    </>
  );

  const empty = lecture.segments.length === 0 && !error && (
    <p className="py-10 text-center text-sm font-semibold text-slate">
      Listening… text appears a few seconds after each pause.
      <br />
      Say <b className="text-ink">“Stop notes”</b> or tap Stop when class ends.
    </p>
  );

  const transcript = (
    <Transcript
      segments={lecture.segments}
      autoScroll
      flagIds={flags}
      pendingText={pending > 0 && !offline ? "transcribing…" : null}
      onEdit={(seg, i, w) => updateLecture(lecture.id, (l) => ({ ...l, segments: editWord(l.segments, seg, i, w) }))}
    />
  );

  return (
    <div className="min-h-dvh bg-white lg:bg-mist">
      {/* Header: phone and desktop */}
      <header className="sticky top-0 z-20 flex items-center gap-2.5 border-b-2 border-line bg-white px-4 py-3 lg:gap-4 lg:px-8">
        <button onClick={() => go("home")} className="icon-btn lg:hidden" aria-label="Leave (keeps recording state)">
          <Icon glyph="close" size={26} className="text-muted" />
        </button>
        <button onClick={() => go("home")} className="hidden items-center gap-1.5 text-[15px] font-extrabold text-violet-dark lg:flex">
          <Icon glyph="back" size={20} /> Home
        </button>
        <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-3">
          <h1 className="truncate font-display text-[22px] font-extrabold leading-none lg:text-[26px]">{lecture.subject}</h1>
          <p className="text-[13px] font-bold text-slate lg:text-sm">Live class</p>
        </div>
        {timer}
        <button onClick={togglePause} className="btn btn-secondary btn-sm hidden lg:inline-flex">
          <Icon glyph={paused ? "play" : "pause"} size={18} /> {paused ? "Resume" : "Pause"}
        </button>
        <button onClick={stopClass} className="btn btn-danger btn-sm hidden lg:inline-flex">
          <Icon glyph="stop" size={18} /> Stop notes
        </button>
      </header>

      {/* Phone */}
      <div className="flex flex-col gap-3 px-4 pb-48 pt-3 lg:hidden">
        <div className="flex items-center gap-2.5 rounded-[20px] bg-mist py-2 pl-1.5 pr-3.5">
          <Bolu pose={paused ? "think" : "listen"} size={64} decorative />
          <div className="flex-1">
            <div className="font-extrabold">{paused ? "Paused" : "Sun raha hoon…"}</div>
            <div className="text-[13px] font-semibold text-slate">Text appears after each pause</div>
          </div>
          <div className="flex h-8 items-center gap-[3px]" aria-hidden="true">
            {bars}
          </div>
        </div>
        {alerts}
        {empty}
        <div className="px-1 pt-1">{transcript}</div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 border-t-2 border-line bg-white px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        {typeLine}
        <p className="text-center text-[13px] font-bold text-slate">
          Say <b className="text-ink">“Stop notes”</b> when class ends
        </p>
        <div className="flex gap-3">
          <button onClick={togglePause} className="btn btn-secondary w-[124px] text-sm">
            <Icon glyph={paused ? "play" : "pause"} size={20} /> {paused ? "Resume" : "Pause"}
          </button>
          <button onClick={stopClass} className="btn btn-danger flex-1">
            <Icon glyph="stop" size={20} /> Stop notes
          </button>
        </div>
      </div>

      {/* Desktop */}
      <div className="mx-auto hidden max-w-[1240px] gap-8 px-8 py-7 lg:flex">
        <main className="card-flat flex min-w-0 flex-1 flex-col gap-4 rounded-[28px] p-8">
          <div className="flex items-center justify-between">
            <h2 className="label">Transcript · as spoken</h2>
            <span className="text-[13px] font-bold text-slate">Click any word to fix it</span>
          </div>
          {alerts}
          {empty}
          <Transcript
            segments={lecture.segments}
            autoScroll
            size="lg"
            flagIds={flags}
            pendingText={pending > 0 && !offline ? "transcribing…" : null}
            onEdit={(seg, i, w) => updateLecture(lecture.id, (l) => ({ ...l, segments: editWord(l.segments, seg, i, w) }))}
          />
          <div className="mt-2 border-t-2 border-line pt-4">{typeLine}</div>
        </main>
        <aside className="flex w-[340px] shrink-0 flex-col gap-5">
          <section className="card-flat flex items-center gap-3 p-4">
            <Bolu pose={paused ? "think" : "listen"} size={84} decorative />
            <div className="flex flex-1 flex-col gap-2">
              <div className="font-extrabold">{paused ? "Paused" : "Sun raha hoon…"}</div>
              <div className="track !h-3" aria-label="Mic level">
                <span className="bg-rose" style={{ width: `${paused ? 0 : Math.round(level * 100)}%` }} />
              </div>
              <div className="text-[13px] font-semibold text-slate">{lecture.segments.length} lines so far</div>
            </div>
          </section>
          <section className="card-flat flex flex-col gap-3 p-[18px]">
            <h2 className="label flex items-center gap-2">
              <Icon glyph="calendar" size={18} /> Deadlines heard · {flagged.length}
            </h2>
            {flagged.length === 0 ? (
              <p className="text-sm font-semibold text-slate">Tests and homework the teacher announces show up here.</p>
            ) : (
              flagged.map((s) => (
                <div key={s.id} className="flex gap-2.5">
                  <span className="ts pt-0.5">{fmtClock(s.t)}</span>
                  <p className="text-sm font-bold leading-snug">“{s.text}”</p>
                </div>
              ))
            )}
            {flagged.length > 0 && <p className="text-[13px] font-semibold text-slate">These go to your Google Calendar after class.</p>}
          </section>
          <section className="card-flat flex flex-col gap-2 p-[18px]">
            <h2 className="label flex items-center gap-2">
              <Icon glyph="sparkle" size={18} /> Terms
            </h2>
            <p className="text-sm font-semibold text-slate">Words the teacher uses without explaining get a two-line explanation after class.</p>
          </section>
          <p className="text-[13px] font-bold text-slate">
            Shortcuts: <span className="kbd">Space</span> pause · <span className="kbd">Esc</span> stop notes
          </p>
        </aside>
      </div>
    </div>
  );
}
