"use client";

import { useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { getLanguage } from "@/lib/languages";
import type { NavTab } from "@/lib/types";
import Bolu from "./Bolu";
import Icon, { type Glyph } from "./Icon";
import LanguagePicker, { scriptFont } from "./LanguagePicker";

const TABS: { id: NavTab; label: string; glyph: Glyph }[] = [
  { id: "home", label: "Home", glyph: "home" },
  { id: "lectures", label: "Lectures", glyph: "book" },
  { id: "ask", label: "Ask & quiz", glyph: "chat" },
  { id: "tasks", label: "Tasks", glyph: "tasks" },
];

/** Navigate to a tab. "Ask" opens the open lecture, else the latest ready one, else Lectures. */
export function useNav() {
  const { go, lectures, active } = useStore();
  return (tab: NavTab) => {
    if (tab !== "ask") return go(tab);
    const target = active?.status === "ready" ? active : lectures.find((l) => l.status === "ready");
    if (target) go("ask", target.id, "doubt");
    else go("lectures");
  };
}

function usePendingCount() {
  const { lectures } = useStore();
  return lectures.reduce((n, l) => n + l.tasks.filter((t) => t.status === "pending").length, 0);
}

export function Logo({ size = 44 }: { size?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <Bolu pose="wave" size={size} decorative />
      <span className="font-display text-[22px] font-extrabold text-violet-dark">Lecture Loop</span>
    </div>
  );
}

export function LanguageButton({ compact }: { compact?: boolean }) {
  const { replyLang, setLang } = useStore();
  const [open, setOpen] = useState(false);
  const lang = getLanguage(replyLang);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={`Reply language: ${lang.name}. Change`}
        className="flex h-10 items-center gap-1.5 rounded-full border-2 border-line bg-white px-3 text-[15px] font-extrabold hover:border-violet-line"
      >
        <Icon glyph="globe" size={18} className="text-violet-dark" />
        <span style={{ fontFamily: scriptFont(lang.code) }}>{lang.native}</span>
        {!compact && <span className="text-[13px] font-bold text-slate">reply language</span>}
      </button>
      {open && (
        <LanguagePicker
          value={replyLang}
          onPick={(c) => {
            setLang(c);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Sidebar({ active }: { active: NavTab }) {
  const nav = useNav();
  const pending = usePendingCount();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-6 border-r-2 border-line bg-white px-4 py-6 lg:flex">
      <div className="px-1">
        <Logo />
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1.5">
        {TABS.map((t) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              onClick={() => nav(t.id)}
              aria-current={on ? "page" : undefined}
              className={`flex h-12 items-center gap-3 rounded-[14px] px-4 text-left text-[15px] uppercase tracking-[0.04em] ${
                on ? "border-2 border-violet-line bg-violet-tint px-[14px] font-black text-violet-dark" : "font-extrabold text-slate hover:bg-mist"
              }`}
            >
              <Icon glyph={t.glyph} />
              {t.label}
              {t.id === "tasks" && pending > 0 && <span className="count ml-auto">{pending}</span>}
            </button>
          );
        })}
      </nav>
      <div className="px-1">
        <LanguageButton />
      </div>
      <div className="flex-1" />
      <div className="card-flat flex flex-col items-center gap-1.5 p-4 text-center">
        <Bolu pose="think" size={80} decorative />
        <p className="text-sm font-bold leading-snug">Tip: keep the phone near the front, mic towards the teacher.</p>
      </div>
      <p className="px-1 text-xs font-semibold text-slate">Saved in this browser tab only. Reloading clears it.</p>
    </aside>
  );
}

function TabBar({ active }: { active: NavTab }) {
  const nav = useNav();
  const pending = usePendingCount();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t-2 border-line bg-white px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 lg:hidden"
    >
      {TABS.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            onClick={() => nav(t.id)}
            aria-current={on ? "page" : undefined}
            className={`relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs ${
              on ? "border-2 border-violet-line bg-violet-tint font-black text-violet-dark" : "font-extrabold text-slate"
            }`}
          >
            <Icon glyph={t.glyph} size={24} />
            {t.label.split(" ")[0]}
            {t.id === "tasks" && pending > 0 && <span className="count absolute right-3 top-1 !text-[10px]">{pending}</span>}
          </button>
        );
      })}
    </nav>
  );
}

/**
 * App frame. Desktop: left sidebar + main column + optional right rail (a real web layout).
 * Phone: single column + bottom tab bar. `tabs={false}` hides the tab bar for detail screens.
 */
export default function Shell({ nav, children, rail, tabs = true, header }: { nav: NavTab; children: ReactNode; rail?: ReactNode; tabs?: boolean; header?: ReactNode }) {
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar active={nav} />
      <div className="min-w-0 flex-1">
        {header}
        <div className={`mx-auto w-full max-w-[680px] px-5 pt-4 lg:flex lg:max-w-[1240px] lg:gap-8 lg:px-10 lg:pt-8 ${tabs ? "pb-28" : "pb-10"} lg:pb-12`}>
          <main className="min-w-0 flex-1">{children}</main>
          {rail && <aside className="hidden w-[340px] shrink-0 flex-col gap-5 lg:flex">{rail}</aside>}
        </div>
      </div>
      {tabs && <TabBar active={nav} />}
    </div>
  );
}
