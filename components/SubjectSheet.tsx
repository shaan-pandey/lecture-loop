"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/id";
import type { Lecture } from "@/lib/types";
import Sheet from "./Sheet";

export function useStartClass() {
  const { addLecture, go } = useStore();
  return (name: string) => {
    const clean = name.trim() || "Class";
    const lecture: Lecture = {
      id: uid("lec_"),
      subject: clean.length <= 5 && clean === clean.toUpperCase() ? clean : clean.charAt(0).toUpperCase() + clean.slice(1),
      startedAt: new Date().toISOString(),
      durationSec: 0,
      segments: [],
      status: "live",
      terms: [],
      tasks: [],
    };
    addLecture(lecture);
    go("live", lecture.id);
  };
}

/** Typed fallback for starting a class (every voice action also has a button). */
export default function SubjectSheet({ onClose }: { onClose: () => void }) {
  const start = useStartClass();
  const [subject, setSubject] = useState("");
  return (
    <Sheet label="Start a class" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onClose();
          start(subject);
        }}
        className="flex flex-col gap-4"
      >
        <h2 className="font-display text-2xl font-extrabold">Which subject?</h2>
        <label className="flex flex-col gap-1.5">
          <span className="sr-only">Subject</span>
          <input autoFocus value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. DBMS" className="input" />
        </label>
        <div className="flex flex-wrap gap-2">
          {["DBMS", "Physics", "Chemistry", "Maths", "Biology"].map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setSubject(s)}
              className={`rounded-full border-2 px-3 py-1 text-sm font-extrabold ${subject === s ? "border-violet bg-violet-tint text-violet-dark" : "border-line"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <button type="submit" className="btn btn-primary w-full">
          Start notes
        </button>
      </form>
    </Sheet>
  );
}
