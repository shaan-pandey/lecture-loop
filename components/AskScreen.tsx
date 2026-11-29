"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { api, useStatus } from "@/lib/api";
import { speak, stopSpeaking } from "@/lib/audio/speak";
import { phrases } from "@/lib/phrases";
import { demoDoubts, demoNotFromClass } from "@/lib/demo";
import { fmtClock, uid } from "@/lib/id";
import { LANGUAGES } from "@/lib/languages";
import { matchOption, tokens } from "@/lib/voice/commands";
import { useVoice } from "@/lib/voice/useVoice";
import type { Lecture, QuizQuestion } from "@/lib/types";
import Shell from "./Shell";
import TopBar from "./TopBar";
import Bolu from "./Bolu";
import Icon from "./Icon";
import MicButton from "./MicButton";

interface DoubtEntry {
  id: string;
  q: string;
  lang: string;
  answer?: string;
  covered?: boolean;
  timestamps?: number[];
  general?: string | null;
  error?: string;
}

interface DoubtResult {
  coveredInClass: boolean;
  answer: string;
  timestamps: number[];
  generalAnswer: string | null;
}

/** Demo: answer from the hand-written doubts in demo-lecture.json (their voice is pre-recorded). */
function demoMatch(q: string): DoubtResult | null {
  const words = tokens(q).join(" ");
  let best: (typeof demoDoubts)[number] | null = null;
  let bestScore = 0;
  for (const d of demoDoubts) {
    const score = d.keywords.filter((k) => words.includes(k.toLowerCase())).length;
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  if (!best) return null;
  return { coveredInClass: true, answer: best.answer, timestamps: [best.t], generalAnswer: null };
}

function spokenText(r: { answer?: string; covered?: boolean; general?: string | null }, lang: string) {
  return r.covered || !r.general ? (r.answer ?? "") : `${r.answer} ${phrases(lang).notFromClass} ${r.general}`;
}

export default function AskScreen({ lecture }: { lecture: Lecture }) {
  const { go, askMode } = useStore();
  const [mode, setMode] = useState<"doubt" | "quiz">(askMode);
  const subject = lecture.subject.split(":")[0];
  const toggle = (
    <div className="flex gap-0.5 rounded-[14px] bg-track p-[3px]" role="tablist" aria-label="Mode">
      {(["doubt", "quiz"] as const).map((m) => (
        <button
          key={m}
          role="tab"
          aria-selected={mode === m}
          onClick={() => {
            stopSpeaking();
            setMode(m);
          }}
          className={`rounded-[11px] px-3.5 py-1.5 text-[13px] lg:px-5 lg:py-2 lg:text-sm ${mode === m ? "bg-white font-black text-violet-dark shadow-[0_2px_0_#D9D4EA]" : "font-extrabold text-slate"}`}
        >
          {m === "doubt" ? "Doubt" : "Quiz"}
        </button>
      ))}
    </div>
  );
  return (
    <Shell nav="ask" tabs={false} header={<TopBar className="lg:hidden" title="Ask Bolu" sub={lecture.subject.replace(":", " ·")} onBack={() => go("notes", lecture.id)} right={toggle} />}>
      <div className="mb-5 hidden items-end justify-between gap-4 lg:flex">
        <div>
          <p className="text-sm font-bold text-slate">
            <button onClick={() => go("notes", lecture.id)} className="font-extrabold text-violet-dark hover:underline">
              {subject} notes
            </button>{" "}
            / Ask &amp; quiz
          </p>
          <h1 className="font-display text-[36px] font-extrabold leading-tight">{mode === "doubt" ? "Ask Bolu a doubt" : "Quiz yourself"}</h1>
        </div>
        {toggle}
      </div>
      {mode === "doubt" ? <DoubtPanel lecture={lecture} /> : <QuizPanel lecture={lecture} />}
    </Shell>
  );
}

function DoubtPanel({ lecture }: { lecture: Lecture }) {
  const { replyLang } = useStore();
  const status = useStatus();
  const voice = useVoice();
  const [entries, setEntries] = useState<DoubtEntry[]>([]);
  const [typed, setTyped] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const lang = replyLang ?? "hi-IN";

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries]);
  useEffect(() => () => stopSpeaking(), []);

  const suggestions = lecture.demo
    ? ["Ma’am ne normalization ke baare mein kya bola?", "2NF mein partial dependency kya hai?", "Kal ka test kab hai?", "Photosynthesis kya hota hai?"]
    : [...lecture.terms.slice(0, 2).map((t) => `${t.term} kya hai?`), "Aaj ki class ka summary batao", "Test kab hai?"];

  async function ask(question: string, spokenLang: string | null) {
    const replyIn = spokenLang && LANGUAGES.some((l) => l.code === spokenLang) ? spokenLang : lang;
    const id = uid("d_");
    setEntries((e) => [...e, { id, q: question, lang: replyIn }]);
    let result: DoubtResult | null = null;
    let error: string | undefined;
    const notFromClass: DoubtResult = { coveredInClass: false, answer: demoNotFromClass, timestamps: [], generalAnswer: null };
    // Demo: prepared answers first (free, pre-recorded voice); only other questions go to the AI.
    if (lecture.demo) result = demoMatch(question);
    if (!result && lecture.demo && status && !status.llm.ready) result = notFromClass;
    if (!result) {
      const r = await api<DoubtResult>("/api/doubt", {
        question,
        lang: replyIn,
        subject: lecture.subject,
        segments: lecture.segments.map(({ t, text, unclear }) => ({ t, text, unclear })),
      });
      if (r.ok) result = r.data;
      else if (lecture.demo) result = notFromClass;
      else error = r.error.message;
    }
    if (!result) {
      setEntries((e) => e.map((x) => (x.id === id ? { ...x, error } : x)));
      return;
    }
    const res = result;
    const entry = { answer: res.answer, covered: res.coveredInClass, timestamps: res.timestamps, general: res.generalAnswer };
    setEntries((e) => e.map((x) => (x.id === id ? { ...x, ...entry } : x)));
    await speak(spokenText(entry, replyIn), replyIn);
  }

  async function onMic() {
    if (voice.state === "listening") return voice.cancel();
    setHint(null);
    const r = await voice.listen(lang, 20);
    if (!r.ok) {
      if (r.reason !== "cancelled") setHint(r.reason === "no-speech" ? phrases(lang).notUnderstood : r.message);
      return;
    }
    ask(r.text, r.language);
  }

  const near = (t: number) => [...lecture.segments].reverse().find((s) => s.t <= t + 1) ?? lecture.segments[0];

  return (
    <div className="lg:flex lg:min-h-[560px] lg:border-2 lg:border-line lg:bg-white lg:max-w-[820px] lg:flex-col lg:rounded-[28px] lg:p-6">
      <div className="flex flex-1 flex-col gap-3.5 pb-36 lg:pb-4">
        {entries.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <Bolu pose="wave" size={120} className="bob" />
            <p className="font-display text-2xl font-extrabold">Apna doubt boliye</p>
            <p className="max-w-sm text-sm font-semibold text-slate">Answers come only from this lecture. Anything else is clearly marked “not from class”.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => ask(s, null)} className="rounded-full border-2 border-line bg-white px-3 py-1.5 text-sm font-bold hover:border-violet-line">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {entries.map((e) => (
          <div key={e.id} className="flex flex-col gap-2.5">
            <div className="bubble-me max-w-[80%] self-end text-[15px] lg:text-base">{e.q}</div>
            <div className="flex items-start gap-1.5">
              <Bolu pose={e.answer ? (e.covered ? "wave" : "think") : "think"} size={44} decorative />
              {e.error ? (
                <div className="flex-1 rounded-[6px_20px_20px_20px] border-2 border-rose/30 bg-rose-soft px-3.5 py-3 text-sm font-bold text-rose-dark">{e.error}</div>
              ) : !e.answer ? (
                <div className="flex gap-1.5 rounded-[6px_20px_20px_20px] border-2 border-line bg-white px-4 py-4" aria-label="Bolu is thinking">
                  <span className="dot h-2 w-2 rounded-full bg-muted" />
                  <span className="dot h-2 w-2 rounded-full bg-muted" />
                  <span className="dot h-2 w-2 rounded-full bg-muted" />
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-2 rounded-[6px_20px_20px_20px] border-2 border-line bg-white px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`chip ${e.covered ? "chip-leaf" : "chip-marigold"}`}>{e.covered ? "From class" : "Not from class"}</span>
                    <button
                      onClick={() => speak(spokenText(e, e.lang), e.lang)}
                      aria-label="Play answer again"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky text-white shadow-[0_3px_0_var(--color-sky-dark)] active:translate-y-[3px] active:shadow-none"
                    >
                      <Icon glyph="volume" size={20} />
                    </button>
                  </div>
                  <p className="text-[15px] font-semibold leading-relaxed lg:text-base">{e.answer}</p>
                  {e.general && (
                    <div className="rounded-xl border-2 border-dashed border-marigold-line p-2.5 text-sm font-semibold leading-relaxed">
                      <b className="text-marigold-ink">General, not from class:</b> {e.general}
                    </div>
                  )}
                  {e.covered &&
                    e.timestamps?.slice(0, 2).map((t) => {
                      const s = near(t);
                      return (
                        <div key={t} className="flex items-start gap-2 rounded-xl bg-mist px-2.5 py-2">
                          <span className="chip chip-violet shrink-0 font-mono normal-case tracking-normal">{fmtClock(s?.t ?? t)}</span>
                          <span className="text-[13px] font-semibold leading-snug text-slate">“{s?.text}”</span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-white px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 lg:static lg:border-0 lg:p-0 lg:pt-4">
        {hint && <p className="mb-2 text-center text-sm font-bold text-rose-dark">{hint}</p>}
        <div className="flex items-center gap-3">
          <MicButton size="md" state={voice.state} onClick={onMic} label="Ask a doubt by voice" />
          <form
            className="flex flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) ask(typed.trim(), null);
              setTyped("");
            }}
          >
            <label className="flex min-w-0 flex-1">
              <span className="sr-only">Type your doubt</span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="…ya type karo" className="input min-w-0 flex-1" />
            </label>
            <button className="btn btn-primary btn-sm h-12" aria-label="Ask">
              <Icon glyph="chevron" size={20} strokeWidth={3} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

type Phase = "intro" | "asking" | "feedback" | "done";

function QuizPanel({ lecture }: { lecture: Lecture }) {
  const { replyLang, updateLecture, go } = useStore();
  const lang = replyLang ?? "hi-IN";
  const p = phrases(lang);
  const voice = useVoice();
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(lecture.quiz ?? null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [spoken, setSpoken] = useState(0);
  const [mistakes, setMistakes] = useState<number[]>([]);
  const [secs, setSecs] = useState(0);
  const [review, setReview] = useState(false);
  const tap = useRef<((i: number | null) => void) | null>(null);
  const next = useRef<(() => void) | null>(null);
  const closed = useRef(false);

  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
      tap.current?.(null);
      next.current?.();
      stopSpeaking();
    };
  }, []);

  async function generate(): Promise<QuizQuestion[] | null> {
    setLoading(true);
    setErr(null);
    const r = await api<{ questions: QuizQuestion[] }>("/api/quiz", {
      mode: "generate",
      subject: lecture.subject,
      lang,
      segments: lecture.segments.map(({ t, text, unclear }) => ({ t, text, unclear })),
    });
    setLoading(false);
    if (!r.ok) {
      setErr(r.error.message);
      return null;
    }
    updateLecture(lecture.id, (l) => ({ ...l, quiz: r.data.questions }));
    setQuiz(r.data.questions);
    return r.data.questions;
  }

  function choose(i: number | null) {
    const fn = tap.current;
    tap.current = null;
    voice.cancel();
    stopSpeaking();
    fn?.(i);
  }

  /** Voice answer (2 tries, LLM grading fallback) racing a tapped option. Returns [index, byVoice]. */
  async function getAnswer(q: QuizQuestion, tapped: Promise<number | null>): Promise<[number | null, boolean]> {
    const viaVoice = (async (): Promise<number | null> => {
      for (let attempt = 0; attempt < 2 && tap.current && !closed.current; attempt++) {
        const r = await voice.listen(lang, 10);
        if (!r.ok) {
          if (r.reason === "cancelled" || r.reason === "key" || r.reason === "mic") return null;
          continue;
        }
        setHeard(r.text);
        let i = matchOption(r.text, q.options);
        if (i === undefined) {
          const g = await api<{ chosenIndex: number }>("/api/quiz", { mode: "grade", question: q.q, options: q.options, spoken: r.text });
          if (g.ok && g.data.chosenIndex >= 0) i = g.data.chosenIndex;
        }
        if (i !== undefined) return i;
        if (attempt === 0 && !closed.current) await speak(p.notUnderstood, lang);
      }
      return null;
    })();
    const first = await Promise.race([viaVoice.then((v) => ({ v, voice: true })), tapped.then((v) => ({ v, voice: false }))]);
    if (first.v !== null) {
      tap.current = null;
      return [first.v, first.voice];
    }
    return [closed.current ? null : await tapped, false];
  }

  async function run() {
    const qs = quiz ?? (await generate());
    if (!qs) return;
    const started = Date.now();
    let got = 0;
    let run = 0;
    let byVoice = 0;
    const wrong: number[] = [];
    setScore(0);
    setStreak(0);
    setSpoken(0);
    setReview(false);
    setPhase("asking");
    for (let i = 0; i < qs.length; i++) {
      if (closed.current) return;
      const q = qs[i];
      setIdx(i);
      setChosen(null);
      setHeard(null);
      setPhase("asking");
      // Arm the options before reading the question, so a tap can interrupt the voice.
      let early: number | null | undefined;
      const tapped = new Promise<number | null>((res) => (tap.current = res));
      tapped.then((v) => (early = v));
      await speak(`${i === 0 ? p.quizIntro + " " : ""}${i + 1}. ${q.q} ${q.options.map((o, j) => `${"ABCD"[j]}: ${o}.`).join(" ")}`, lang);
      await Promise.resolve();
      const [a, viaVoice] = early !== undefined ? [early, false] : await getAnswer(q, tapped);
      if (a === null || closed.current) return;
      if (viaVoice) setSpoken(++byVoice);
      setChosen(a);
      setPhase("feedback");
      const right = a === q.answerIndex;
      if (right) {
        got++;
        run++;
      } else {
        run = 0;
        wrong.push(i);
      }
      setScore(got);
      setStreak(run);
      // Speak the feedback; Continue (tap) skips ahead, otherwise move on shortly after.
      const cont = new Promise<void>((res) => (next.current = res));
      await Promise.race([speak(`${right ? p.correct : p.wrong(q.options[q.answerIndex])} ${q.explanation}`, lang).then(() => new Promise((r) => setTimeout(r, 1400))), cont]);
      next.current = null;
      stopSpeaking();
    }
    setMistakes(wrong);
    setSecs(Math.round((Date.now() - started) / 1000));
    setPhase("done");
    await speak(p.score(got, qs.length), lang);
  }

  if (phase === "intro" || !quiz) {
    return (
      <div className="card-flat mx-auto flex max-w-[640px] flex-col items-center gap-2 px-6 py-10 text-center">
        <Bolu pose="think" size={140} className="bob" />
        <h2 className="font-display text-[28px] font-extrabold leading-tight">Quiz me on today’s class</h2>
        <p className="max-w-sm text-[15px] font-semibold text-slate">5 questions, read out loud. Answer by voice (“B”, “doosra wala”, or the answer itself) or tap.</p>
        {err && <p className="mt-2 rounded-xl bg-rose-soft p-3 text-sm font-bold text-rose-dark">{err}</p>}
        <button onClick={run} disabled={loading} className="btn btn-primary mt-4 w-full max-w-xs">
          {loading ? "Making questions…" : "Start quiz"}
        </button>
      </div>
    );
  }

  if (phase === "done") {
    const pct = score / quiz.length;
    const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-4 pb-8 pt-2 text-center">
        <div className="bubble text-lg">{pct >= 0.8 ? "Kamaal kar diya!" : pct >= 0.4 ? "Achha hai! Ek baar aur?" : "Koi baat nahi, chalo revise karte hain."}</div>
        <Bolu pose={pct >= 0.6 ? "cheer" : "think"} size={210} />
        <h2 className="font-display text-[34px] font-extrabold leading-none text-[#A86400]">Quiz complete!</h2>
        <div className="grid w-full grid-cols-3 gap-2.5">
          {[
            { k: "Score", v: `${score} / ${quiz.length}`, c: "border-marigold", h: "bg-marigold text-ink" },
            { k: "Spoken", v: `${spoken} / ${quiz.length}`, c: "border-leaf", h: "bg-leaf text-white" },
            { k: "Time", v: mm, c: "border-sky", h: "bg-sky text-white" },
          ].map((s) => (
            <div key={s.k} className={`flex flex-col overflow-hidden rounded-[18px] border-2 bg-white ${s.c}`}>
              <span className={`py-1 text-[11px] font-black uppercase tracking-[0.08em] ${s.h}`}>{s.k}</span>
              <span className="py-2.5 font-display text-2xl font-extrabold">{s.v}</span>
            </div>
          ))}
        </div>
        {review && (
          <div className="flex w-full flex-col gap-2 text-left">
            {mistakes.map((i) => (
              <div key={i} className="rounded-2xl border-2 border-line bg-white p-3">
                <div className="font-extrabold">{quiz[i].q}</div>
                <div className="text-sm font-bold text-leaf-dark">✓ {quiz[i].options[quiz[i].answerIndex]}</div>
                <div className="text-sm font-semibold text-slate">{quiz[i].explanation}</div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 flex w-full flex-col gap-3">
          {mistakes.length > 0 && !review && (
            <button onClick={() => setReview(true)} className="btn btn-secondary">
              Review {mistakes.length} mistake{mistakes.length > 1 ? "s" : ""}
            </button>
          )}
          <button onClick={run} className="btn btn-secondary">
            Try again
          </button>
          <button onClick={() => go("notes", lecture.id)} className="btn btn-primary">
            Done
          </button>
        </div>
      </div>
    );
  }

  const q = quiz[idx];
  const right = chosen === q.answerIndex;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-4 pb-48 lg:pb-6">
      <div className="flex items-center gap-3">
        <button onClick={() => go("notes", lecture.id)} className="icon-btn hidden lg:inline-flex" aria-label="Quit quiz">
          <Icon glyph="close" size={26} className="text-muted" />
        </button>
        <div className="track flex-1" role="progressbar" aria-valuemin={0} aria-valuemax={quiz.length} aria-valuenow={idx + (phase === "feedback" ? 1 : 0)}>
          <span className="bg-leaf" style={{ width: `${((idx + (phase === "feedback" ? 1 : 0)) / quiz.length) * 100}%` }} />
        </div>
        <span className="flex items-center gap-1 text-base font-black text-marigold-ink" aria-label={`Streak ${streak}`}>
          <Icon glyph="flame" size={22} className="text-marigold" /> {streak}
        </span>
      </div>
      <span className="text-[13px] font-black uppercase tracking-[0.1em] text-violet">
        Question {idx + 1} of {quiz.length}
      </span>
      <div className="flex items-center gap-3">
        <button
          onClick={() => speak(`${q.q} ${q.options.map((o, j) => `${"ABCD"[j]}: ${o}.`).join(" ")}`, lang)}
          aria-label="Hear the question again"
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-sky text-white shadow-[0_4px_0_var(--color-sky-dark)] active:translate-y-1 active:shadow-none"
        >
          <Icon glyph="volume" size={26} />
        </button>
        <h2 className="font-display text-2xl font-extrabold leading-tight lg:text-[28px]">{q.q}</h2>
      </div>
      <div className="mt-1 flex flex-col gap-2.5">
        {q.options.map((o, i) => {
          const state = phase === "feedback" ? (i === q.answerIndex ? "right" : i === chosen ? "wrong" : "idle") : "idle";
          return (
            <button
              key={i}
              disabled={phase !== "asking"}
              onClick={() => choose(i)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3.5 py-2 text-left text-base font-bold transition active:translate-y-1 active:shadow-none ${
                state === "right"
                  ? "border-leaf bg-leaf-soft text-leaf-dark shadow-[0_4px_0_var(--color-leaf)]"
                  : state === "wrong"
                    ? "border-rose bg-rose-soft text-rose-dark shadow-[0_4px_0_var(--color-rose)]"
                    : "border-line bg-white shadow-[0_4px_0_var(--color-line)] enabled:hover:border-violet-line"
              }`}
            >
              <span
                className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] text-sm font-black ${
                  state === "right" ? "bg-leaf text-white" : state === "wrong" ? "bg-rose text-white" : "border-2 border-line text-slate"
                }`}
              >
                {state === "right" ? <Icon glyph="check" size={18} strokeWidth={3} /> : state === "wrong" ? <Icon glyph="close" size={16} strokeWidth={3} /> : "ABCD"[i]}
              </span>
              {o}
            </button>
          );
        })}
      </div>
      <p className="flex items-center gap-2 text-sm font-bold text-slate">
        <Icon glyph="mic" size={18} className={voice.state === "listening" ? "text-rose" : "text-violet"} />
        {heard ? `Heard: “${heard}”` : voice.state === "listening" ? "Listening… say A, B, C or D" : "Tap an option or speak"}
      </p>

      {phase === "feedback" && (
        <div
          className={`slide-up fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3.5 px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-4 lg:static lg:rounded-3xl lg:p-5 ${right ? "bg-leaf-soft" : "bg-rose-soft"}`}
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white">
              <Icon glyph={right ? "check" : "close"} size={28} strokeWidth={3} className={right ? "text-leaf" : "text-rose"} />
            </span>
            <div>
              <div className={`font-display text-2xl font-extrabold leading-none ${right ? "text-leaf-dark" : "text-rose-dark"}`}>{right ? p.correct : "Arre, galat!"}</div>
              <div className={`mt-1 text-sm font-bold leading-snug ${right ? "text-leaf-dark" : "text-rose-dark"}`}>
                {!right && <>Sahi: {q.options[q.answerIndex]}. </>}
                {q.explanation}
              </div>
            </div>
          </div>
          <button onClick={() => next.current?.()} className={`btn ${right ? "btn-success" : "btn-danger"}`}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}
