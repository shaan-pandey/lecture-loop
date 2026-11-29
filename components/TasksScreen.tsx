"use client";

import { useStore } from "@/lib/store";
import type { Lecture, Task } from "@/lib/types";
import Shell from "./Shell";
import Bolu from "./Bolu";
import TaskCard from "./TaskCard";

export default function TasksScreen() {
  const { lectures, updateLecture } = useStore();
  const all = lectures.flatMap((lecture) => lecture.tasks.map((task) => ({ task, lecture })));
  const byDue = (a: { task: Task }, b: { task: Task }) => ((a.task.dueISO ?? "9") < (b.task.dueISO ?? "9") ? -1 : 1);
  const groups: { title: string; items: { task: Task; lecture: Lecture }[] }[] = [
    { title: "In your Google Calendar", items: all.filter((x) => x.task.status !== "discarded").sort(byDue) },
    { title: "Removed", items: all.filter((x) => x.task.status === "discarded") },
  ];

  function update(lectureId: string, taskId: string, patch: Partial<Task>) {
    updateLecture(lectureId, (l) => ({ ...l, tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)) }));
  }

  return (
    <Shell nav="tasks">
      <div className="flex max-w-[760px] flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-extrabold leading-tight lg:text-[36px]">Tests &amp; homework</h1>
          <p className="text-sm font-semibold text-slate">Bolu catches these during class and adds them to your Google Calendar.</p>
        </div>
        {all.length === 0 && (
          <div className="card-flat flex flex-col items-center gap-2 p-8 text-center">
            <Bolu pose="listen" size={110} decorative />
            <p className="font-display text-xl font-extrabold">Nothing announced yet</p>
            <p className="max-w-sm text-sm font-semibold text-slate">When a teacher says “kal test hai” or “Monday tak submit karo”, it shows up here.</p>
          </div>
        )}
        {groups
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <section key={g.title} className="flex flex-col gap-3">
              <h2 className="label">
                {g.title} · {g.items.length}
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {g.items.map(({ task, lecture }) => (
                  <TaskCard key={task.id} task={task} subject={lecture.subject.split(":")[0]} onChange={(p) => update(lecture.id, task.id, p)} />
                ))}
              </div>
            </section>
          ))}
      </div>
    </Shell>
  );
}
