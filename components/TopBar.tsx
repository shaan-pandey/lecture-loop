"use client";

import type { ReactNode } from "react";
import Icon from "./Icon";

/** Phone header for detail screens: back, title, optional right slot. */
export default function TopBar({ title, sub, onBack, right, className = "" }: { title: string; sub?: string; onBack: () => void; right?: ReactNode; className?: string }) {
  return (
    <header className={`sticky top-0 z-20 flex items-center gap-2 bg-mist/95 px-3 pb-2 pt-3 backdrop-blur ${className}`}>
      <button onClick={onBack} aria-label="Back" className="icon-btn">
        <Icon glyph="back" size={26} className="text-slate" />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-[22px] font-extrabold leading-tight">{title}</h1>
        {sub && <p className="truncate text-[13px] font-bold text-slate">{sub}</p>}
      </div>
      {right}
    </header>
  );
}
