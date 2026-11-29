"use client";

import { useEffect, useRef, useState } from "react";
import type { Segment } from "@/lib/types";
import { fmtClock } from "@/lib/id";
import Icon from "./Icon";

interface Props {
  segments: Segment[];
  onEdit?: (segId: string, wordIndex: number, newWord: string) => void;
  highlightT?: number | null;
  autoScroll?: boolean;
  pendingText?: string | null;
  flagIds?: Set<string>; // segments where a test/homework was heard
  size?: "md" | "lg" | "sm";
}

/**
 * Transcript in the original mixed language. Every word is a button so a student can fix
 * a misheard word. Unclear audio shows as [unclear] instead of a guess.
 */
export default function Transcript({ segments, onEdit, highlightT, autoScroll, pendingText, flagIds, size = "md" }: Props) {
  const [editing, setEditing] = useState<{ seg: string; i: number; value: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const hl = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (autoScroll) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [segments.length, autoScroll, pendingText]);

  useEffect(() => {
    if (highlightT != null) hl.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightT]);

  const hlId = highlightT == null ? null : [...segments].reverse().find((s) => s.t <= highlightT + 1)?.id;
  const text = size === "lg" ? "text-[18px] leading-[1.6]" : size === "sm" ? "text-sm leading-normal" : "text-base leading-relaxed";

  return (
    <ul className="flex flex-col gap-3.5">
      {segments.map((s) => (
        <li key={s.id} ref={s.id === hlId ? hl : undefined} className="flex flex-col gap-2">
          <div className={`flex gap-3 rounded-xl ${s.id === hlId ? "-mx-2 bg-violet-tint px-2 py-1 ring-2 ring-violet-line" : ""}`}>
            <span className="ts w-11 shrink-0 pt-1">{fmtClock(s.t)}</span>
            {s.unclear ? (
              <span className="self-start rounded-[10px] bg-track px-2.5 py-0.5 text-sm font-extrabold text-slate">[unclear]</span>
            ) : (
              <p className={`font-semibold ${text} ${flagIds?.has(s.id) ? "rounded-md bg-marigold-soft px-1" : ""}`}>
                {s.text.split(/\s+/).map((w, i) =>
                  editing && editing.seg === s.id && editing.i === i ? (
                    <form
                      key={i}
                      className="inline"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editing.value.trim()) onEdit?.(s.id, i, editing.value.trim());
                        setEditing(null);
                      }}
                    >
                      <input
                        autoFocus
                        value={editing.value}
                        onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                        onBlur={() => setEditing(null)}
                        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                        className="w-28 rounded-lg border-2 border-violet bg-white px-1.5"
                        aria-label="Correct this word"
                      />{" "}
                    </form>
                  ) : (
                    <span key={i}>
                      <button
                        type="button"
                        disabled={!onEdit}
                        onClick={() => setEditing({ seg: s.id, i, value: w })}
                        className="rounded px-px hover:bg-violet-soft disabled:hover:bg-transparent"
                      >
                        {w}
                      </button>{" "}
                    </span>
                  ),
                )}
                {s.edited && <span className="chip chip-violet ml-1 !px-1.5 !py-0 !text-[10px]">edited</span>}
              </p>
            )}
          </div>
          {flagIds?.has(s.id) && (
            <div className="ml-14 flex items-center gap-2 rounded-2xl border-2 border-marigold-line bg-marigold-wash px-3 py-2 text-sm font-bold">
              <Icon glyph="calendar" size={18} className="shrink-0 text-marigold-ink" />
              Deadline spotted. It goes to your calendar after class.
            </div>
          )}
        </li>
      ))}
      {pendingText && (
        <li className="flex gap-3 text-sm font-bold text-muted">
          <span className="ts w-11">…</span>
          <span className="blink">{pendingText}</span>
        </li>
      )}
      <div ref={end} />
    </ul>
  );
}

export function editWord(segments: Segment[], segId: string, wordIndex: number, newWord: string): Segment[] {
  return segments.map((s) => {
    if (s.id !== segId) return s;
    const words = s.text.split(/\s+/);
    words[wordIndex] = newWord;
    return { ...s, text: words.join(" "), edited: true };
  });
}

const DEADLINE = /\b(test|exam|quiz|viva|homework|assignment|submit|deadline|project)\b|टेस्ट|परीक्षा|होमवर्क|परीक्षा|পরীক্ষা|পরীক্ষা|పరీక్ష|தேர்வு/i;

/** Segments that probably announce a test or homework (cheap live hint; the LLM decides after class). */
export function deadlineSegments(segments: Segment[]): Set<string> {
  return new Set(segments.filter((s) => !s.unclear && DEADLINE.test(s.text) && /(kal|parson|baje|tak|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next|aaj|tomorrow|\d)/i.test(s.text)).map((s) => s.id));
}
