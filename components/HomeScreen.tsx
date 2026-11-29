"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { getLanguage, isDemoLang } from "@/lib/languages";
import { useVoice } from "@/lib/voice/useVoice";
import { findSubject, matchCommand, type Command } from "@/lib/voice/commands";
import { phrases } from "@/lib/phrases";
import { speak } from "@/lib/audio/speak";
import { api, loadStatus } from "@/lib/api";
import Shell, { LanguageButton, Logo } from "./Shell";
import Bolu from "./Bolu";
import Icon from "./Icon";
import KeyBanner from "./KeyBanner";
import MicButton from "./MicButton";
import VoiceBubble from "./VoiceBubble";
import LectureCard from "./LectureCard";
import ComingUp from "./ComingUp";
import SubjectSheet, { useStartClass } from "./SubjectSheet";

interface IntentResult {
  intent: Command["intent"] | "unknown";
  subject: string | null;
  confidence: number;
  normalized: string;
}

export default function HomeScreen() {
  const { replyLang, setLang, lectures, go } = useStore();
  const lang = getLanguage(replyLang);
  const p = phrases(replyLang);
  const voice = useVoice();
  const startClass = useStartClass();
  const [subjectSheet, setSubjectSheet] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [fails, setFails] = useState(0);
  const micRef = useRef<() => void>(() => {});

  async function say(text: string) {
    setSaid(text);
    await speak(text, lang.code);
  }

  async function failed() {
    const n = fails + 1;
    setFails(n);
    await say(n >= 2 ? p.pickBelow : p.notUnderstood);
  }

  /** Keyword matcher first, LLM fallback, then "Did you mean…?". */
  async function understand(text: string): Promise<Command | null> {
    const quick = matchCommand(text, "home");
    if (quick) return quick;
    const ai = await api<IntentResult>("/api/intent", { text, context: "home" });
    if (!ai.ok || ai.data.intent === "unknown") return null;
    const cmd: Command = { intent: ai.data.intent, subject: ai.data.subject ?? undefined };
    if (ai.data.confidence >= 0.75) return cmd;
    await say(p.didYouMean(text, ai.data.normalized));
    const r = await voice.listen(lang.code, 6);
    if (r.ok) {
      setHeard(r.text);
      if (matchCommand(r.text, "confirm")?.intent === "yes") return cmd;
    }
    return null;
  }

  async function onMic() {
    if (voice.state === "listening") return voice.cancel();
    if (voice.state === "thinking") return;
    setHint(null);
    // No speech-to-text key: go straight to the typed fallback instead of a dead mic.
    const status = await loadStatus();
    if (status && !status.stt.ready) {
      setHint("Voice is off (key not set). Type the subject instead.");
      return setSubjectSheet(true);
    }
    const r = await voice.listen(lang.code);
    if (!r.ok) {
      if (r.reason === "cancelled") return;
      if (r.reason === "no-speech") return failed();
      setHint(r.message);
      return;
    }
    setHeard(r.text);
    // Just a subject ("DBMS") counts as "start DBMS class".
    const cmd = (await understand(r.text)) ?? (findSubject(r.text) ? { intent: "start_class" as const, subject: findSubject(r.text) } : null);
    if (!cmd) return failed();
    setFails(0);
    await run(cmd);
  }
  micRef.current = onMic;

  async function run(cmd: Command) {
    switch (cmd.intent) {
      case "start_class": {
        let subject = cmd.subject;
        if (!subject) {
          await say(p.whichSubject);
          const r = await voice.listen(lang.code, 6);
          if (r.ok) {
            setHeard(r.text);
            subject = findSubject(r.text) ?? r.text.replace(/[.!?।]/g, "").trim().split(/\s+/).slice(0, 3).join(" ");
          }
        }
        if (!subject) return setSubjectSheet(true);
        await say(p.started(subject));
        return startClass(subject);
      }
      case "quiz": {
        const target = lectures.find((l) => l.status === "ready");
        if (target) return go("ask", target.id, "quiz");
        return go("lectures");
      }
      case "language":
        if (cmd.lang && !isDemoLang(cmd.lang)) return say("Abhi demo mein sirf Hindi available hai.");
        if (cmd.lang) {
          setLang(cmd.lang);
          const np = phrases(cmd.lang);
          setSaid(np.langSet);
          await speak(np.langSet, cmd.lang);
        }
        return;
      default:
        return failed();
    }
  }

  // Desktop: Space starts talking (unless typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.code !== "Space" || e.repeat || ["INPUT", "TEXTAREA", "BUTTON", "SELECT", "A"].includes(t.tagName)) return;
      e.preventDefault();
      micRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ready = lectures.find((l) => l.status === "ready");
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  const conversation = (
    <>
      <VoiceBubble said={said} heard={heard} hint={hint} />
      {fails >= 2 && (
        <div className="grid w-full grid-cols-2 gap-2" role="group" aria-label="Likely options">
          {["DBMS", "Physics", "Chemistry", "Maths"].map((s) => (
            <button
              key={s}
              onClick={() => {
                setFails(0);
                run({ intent: "start_class", subject: s });
              }}
              className="btn btn-secondary btn-sm normal-case tracking-normal"
            >
              Start {s}
            </button>
          ))}
          <button onClick={() => setSubjectSheet(true)} className="btn btn-secondary btn-sm col-span-2 normal-case tracking-normal">
            Type the subject
          </button>
        </div>
      )}
    </>
  );

  const rail = (
    <>
      <section className="card-flat flex flex-col gap-3 p-[18px]">
        <h2 className="label">Coming up</h2>
        <ComingUp detailed />
      </section>
      {ready ? (
        <section className="flex flex-col gap-2.5 rounded-3xl bg-violet p-5 text-white shadow-[0_5px_0_var(--color-violet-dark)]">
          <div className="flex items-center gap-2 text-[13px] font-black uppercase tracking-[0.1em] text-[#FFE7B5]">
            <Icon glyph="bulb" size={20} className="text-marigold-line" /> Revise today
          </div>
          <div className="font-display text-2xl font-extrabold leading-tight">Quiz yourself on {ready.subject.split(":").pop()?.trim()}</div>
          <div className="text-[15px] font-semibold text-violet-soft">5 questions, read out loud. About 2 minutes.</div>
          <button onClick={() => go("ask", ready.id, "quiz")} className="btn btn-white mt-1.5">
            Start quiz
          </button>
        </section>
      ) : (
        <section className="card-flat flex flex-col items-center gap-2 p-5 text-center">
          <Bolu pose="wave" size={96} decorative />
          <div className="font-display text-xl font-extrabold">No notes yet</div>
          <p className="text-sm font-semibold text-slate">Record a class and Bolu will make notes, terms and a quiz from it.</p>
          <button onClick={() => setSubjectSheet(true)} className="btn btn-accent mt-1 w-full">
            Start a class
          </button>
        </section>
      )}
    </>
  );

  return (
    <Shell nav="home" rail={rail}>
      <div className="flex flex-col gap-5 lg:gap-7">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <LanguageButton compact />
        </div>

        <div>
          <h1 className="font-display text-[28px] font-extrabold leading-tight lg:text-[38px]">Namaste! Aaj kaunsi class hai?</h1>
          <p className="hidden text-base font-semibold text-slate lg:block">{today}</p>
        </div>

        {/* Phone: stacked mic card. Desktop: wide card with Bolu, text and the mic. */}
        <section className="card flex flex-col items-center gap-3 px-5 pb-5 pt-6 lg:flex-row lg:gap-7 lg:px-7 lg:py-6">
          <Bolu pose={voice.state === "listening" ? "listen" : "wave"} size={150} className="hidden shrink-0 lg:block" />
          <div className="order-2 flex flex-col items-center gap-1 text-center lg:order-none lg:flex-1 lg:items-start lg:text-left">
            <h2 className="font-display text-[22px] font-extrabold leading-tight lg:text-[28px]">
              {voice.state === "listening" ? "Sun raha hoon…" : voice.state === "thinking" ? "Samajh raha hoon…" : "Tap Start"}
            </h2>
            <p className="hidden text-base font-semibold text-slate lg:block">
              Click the mic or press <span className="kbd">Space</span>, then say the subject.
            </p>
          </div>
          <MicButton size="lg" state={voice.state} onClick={onMic} label="Start a class by voice" halo />
          <div className="order-3 w-full lg:hidden">{conversation}</div>
        </section>
        <div className="hidden lg:block">{conversation}</div>

        <KeyBanner />

        <section className="flex flex-col gap-2 lg:hidden">
          <h2 className="label">Coming up</h2>
          <ComingUp limit={2} />
        </section>

        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="label lg:font-display lg:text-2xl lg:normal-case lg:tracking-normal lg:text-ink">Your lectures</h2>
            <button onClick={() => go("lectures")} className="text-sm font-extrabold text-violet-dark hover:underline">
              See all
            </button>
          </div>
          {lectures.length === 0 ? (
            <div className="card-flat flex items-center gap-3 p-4">
              <Bolu pose="think" size={64} decorative />
              <p className="text-sm font-semibold text-slate">No lectures yet. Tap Start in class.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2.5 lg:hidden">
                {lectures.slice(0, 4).map((l) => (
                  <LectureCard key={l.id} row lecture={l} onOpen={() => go(l.status === "live" ? "live" : "notes", l.id)} />
                ))}
              </div>
              <div className="hidden grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4 lg:grid">
                {lectures.map((l) => (
                  <LectureCard key={l.id} lecture={l} onOpen={() => go(l.status === "live" ? "live" : "notes", l.id)} />
                ))}
              </div>
            </>
          )}
          <p className="text-xs font-semibold text-slate lg:hidden">Saved in this tab only. Reloading clears it.</p>
        </section>
      </div>
      {subjectSheet && <SubjectSheet onClose={() => setSubjectSheet(false)} />}
    </Shell>
  );
}
