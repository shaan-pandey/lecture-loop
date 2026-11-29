"use client";

import type { Task } from "@/lib/types";
import { fmtDue } from "@/lib/calendar";
import Icon from "./Icon";

/** A test or homework the teacher announced. It is added to Google Calendar automatically. */
export default function TaskCard({ task, subject, onChange }: { task: Task; subject: string; onChange: (patch: Partial<Task>) => void }) {
  const removed = task.status === "discarded";
  return (
    <div className={`rounded-[20px] border-2 p-4 ${removed ? "border-line bg-white opacity-60" : "border-marigold-line bg-marigold-wash shadow-[0_4px_0_var(--color-marigold-line)]"}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${task.kind === "test" ? "bg-marigold text-ink" : "bg-violet-soft text-violet-dark"}`}>
          <Icon glyph={task.kind === "test" ? "calendar" : "tasks"} size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-marigold">{task.kind}</span>
            <span className="text-xs font-bold text-slate">{subject}</span>
          </div>
          <div className="mt-1 font-extrabold leading-snug">{task.title}</div>
          <div className="text-sm font-bold text-marigold-ink">{fmtDue(task)}</div>
          <div className="text-xs font-semibold italic text-slate">Teacher said: “{task.dueText}”</div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {removed ? (
          <span className="text-sm font-bold text-slate">Removed from calendar</span>
        ) : (
          <span className="chip chip-leaf normal-case tracking-normal">
            <Icon glyph="check" size={12} strokeWidth={3} /> Added to Google Calendar
          </span>
        )}
        <button onClick={() => onChange({ status: removed ? "confirmed" : "discarded" })} className="text-sm font-extrabold text-violet-dark underline">
          {removed ? "Undo" : "Remove"}
        </button>
      </div>
    </div>
  );
}
