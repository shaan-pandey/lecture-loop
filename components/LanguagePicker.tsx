"use client";

import { LANGUAGES, isDemoLang } from "@/lib/languages";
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
      {LANGUAGES.filter((l) => l.top).map((l) => {
        const enabled = isDemoLang(l.code);
        return (
          <button
            key={l.code}
            disabled={!enabled}
            aria-disabled={!enabled}
            title={enabled ? undefined : "Not available in the demo"}
            onClick={() => enabled && onPick(l.code)}
            className={`tile relative flex h-[76px] flex-col justify-center px-4 ${value === l.code ? "tile-on" : ""}`}
          >
            {enabled && (
              <span className="absolute -top-2.5 right-3 rounded-full bg-rose px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-[0_2px_0_var(--color-rose-dark)]">
                Demo only
              </span>
            )}
            <span className="text-2xl font-extrabold leading-tight" style={{ fontFamily: scriptFont(l.code) }}>
              {l.native}
            </span>
            <span className={`text-[13px] font-bold ${value === l.code ? "text-violet-dark" : "text-slate"}`}>{l.name}</span>
          </button>
        );
      })}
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
