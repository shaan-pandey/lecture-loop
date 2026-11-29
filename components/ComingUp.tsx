"use client";

import { useStore } from "@/lib/store";
import { fmtDue } from "@/lib/calendar";
import type { Lecture, Task } from "@/lib/types";
import Icon from "./Icon";

export function upcoming(lectures: Lecture[]): { task: Task; lecture: Lecture }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return lectures
    .flatMap((lecture) => lecture.tasks.map((task) => ({ task, lecture })))
    .filter(({ task }) => task.status !== "discarded" && task.dueISO && new Date(task.dueISO.length > 10 ? task.dueISO : task.dueISO + "T23:59") >= today)
    .sort((a, b) => (a.task.dueISO! < b.task.dueISO! ? -1 : 1));
}

/** Next tests and homework across all lectures. */
export default function ComingUp({ limit = 3 }: { detailed?: boolean; limit?: number }) {
  const { lectures, go } = useStore();
  const items = upcoming(lectures).slice(0, limit);
  if (items.length === 0) {
    return <p className="rounded-[18px] border-2 border-dashed border-line p-4 text-sm font-semibold text-slate">No tests or homework yet. Bolu catches them during class.</p>;
  }
  return (
    <div className="flex flex-col gap-2.5">
      {items.map(({ task, lecture }) => {
        const subject = lecture.subject.split(":")[0];
        const test = task.kind === "test";
        return (
          <div
            key={task.id}
            className={`rounded-[20px] border-2 p-3.5 ${test ? "border-marigold-line bg-marigold-wash shadow-[0_4px_0_var(--color-marigold-line)]" : "border-line bg-white shadow-[0_4px_0_var(--color-line)]"}`}
          >
            <button onClick={() => go("notes", lecture.id)} className="flex w-full items-center gap-3 text-left">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${test ? "bg-marigold text-ink" : "bg-violet-soft text-violet-dark"}`}>
                <Icon glyph={test ? "calendar" : "tasks"} size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-extrabold">
                  {subject} {task.kind}
                </span>
                <span className={`block text-[13px] font-bold ${test ? "text-marigold-ink" : "text-slate"}`}>
                  {fmtDue(task)} · in Google Calendar
                </span>
              </span>
              <Icon glyph="chevron" size={20} className={test ? "text-marigold-ink" : "text-muted"} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
