"use client";

import { LANGUAGES } from "@/lib/languages";
import Icon from "./Icon";
import Sheet from "./Sheet";

/** Script-aware font per language so each name renders in its own Baloo family. */
export function scriptFont(code: string): string {
  if (code === "bn-IN" || code === "as-IN") return "'Baloo Da 2', var(--font-display)";
  if (code === "ta-IN") return "'Baloo Thambi 2', var(--font-display)";
  if (code === "te-IN") return "'Baloo Tammudu 2', var(--font-display)";
  return "var(--font-display)";
}

export function LanguageTiles({ value, onPick }: { value: string | null; onPick: (code: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {LANGUAGES.filter((l) => l.top).map((l) => (
        <button key={l.code} onClick={() => onPick(l.code)} className={`tile flex h-[76px] flex-col justify-center px-4 ${value === l.code ? "tile-on" : ""}`}>
          <span className="text-2xl font-extrabold leading-tight" style={{ fontFamily: scriptFont(l.code) }}>
            {l.native}
          </span>
          <span className={`text-[13px] font-bold ${value === l.code ? "text-violet-dark" : "text-slate"}`}>{l.name}</span>
        </button>
      ))}
    </div>
  );
}

export default function LanguagePicker({ value, onPick, onClose }: { value: string | null; onPick: (code: string) => void; onClose: () => void }) {
  return (
    <Sheet label="Choose reply language" onClose={onClose}>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold">Reply language</h2>
        <button onClick={onClose} className="icon-btn" aria-label="Close">
          <Icon glyph="close" className="text-muted" />
        </button>
      </div>
      <p className="mb-4 text-sm font-semibold text-slate">Bolu will talk to you in this language.</p>
      <LanguageTiles value={value} onPick={onPick} />
    </Sheet>
  );
}
