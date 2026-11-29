"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import Shell, { LanguageButton } from "./Shell";
import Bolu from "./Bolu";
import Icon from "./Icon";
import LectureCard from "./LectureCard";
import ComingUp from "./ComingUp";
import SubjectSheet from "./SubjectSheet";

export default function LecturesScreen() {
  const { lectures, go } = useStore();
  const [sheet, setSheet] = useState(false);
  const open = (id: string, live: boolean) => go(live ? "live" : "notes", id);

  return (
    <Shell
      nav="lectures"
      rail={
        <section className="card-flat flex flex-col gap-3 p-[18px]">
          <h2 className="label">Coming up</h2>
          <ComingUp detailed />
        </section>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-extrabold leading-tight lg:text-[36px]">Lectures</h1>
            <p className="text-sm font-semibold text-slate">Saved in this browser tab only. Reloading clears them.</p>
          </div>
          <div className="lg:hidden">
            <LanguageButton compact />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button onClick={() => setSheet(true)} className="btn btn-primary btn-sm">
            <Icon glyph="plus" size={18} strokeWidth={3} /> New class
          </button>
        </div>

        {lectures.length === 0 ? (
          <div className="card-flat flex flex-col items-center gap-2 p-8 text-center">
            <Bolu pose="think" size={110} decorative />
            <p className="font-display text-xl font-extrabold">No lectures yet</p>
            <p className="max-w-sm text-sm font-semibold text-slate">Start a class and Bolu will write the notes.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2.5 lg:hidden">
              {lectures.map((l) => (
                <LectureCard key={l.id} row lecture={l} onOpen={() => open(l.id, l.status === "live")} />
              ))}
            </div>
            <div className="hidden grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4 lg:grid">
              {lectures.map((l) => (
                <LectureCard key={l.id} lecture={l} onOpen={() => open(l.id, l.status === "live")} />
              ))}
            </div>
          </>
        )}
      </div>
      {sheet && <SubjectSheet onClose={() => setSheet(false)} />}
    </Shell>
  );
}
