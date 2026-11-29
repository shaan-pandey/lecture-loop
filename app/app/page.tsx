"use client";

import { useRef } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import HomeScreen from "@/components/HomeScreen";
import LecturesScreen from "@/components/LecturesScreen";
import TasksScreen from "@/components/TasksScreen";
import NotesScreen from "@/components/NotesScreen";
import LiveClassScreen from "@/components/LiveClassScreen";
import Onboarding from "@/components/Onboarding";
import AskScreen from "@/components/AskScreen";
import { isStopCommand } from "@/lib/voice/commands";
import { processLecture } from "@/lib/finish";

function Screens() {
  const { screen, active, lectures, updateLecture, go, replyLang } = useStore();
  const latestRef = useRef(lectures);
  latestRef.current = lectures;

  async function stopLecture(id: string, durationSec: number, drained: Promise<void>) {
    updateLecture(id, (l) => ({ ...l, durationSec, status: "processing" }));
    go("notes", id);
    await drained; // wait for the last audio chunks to be transcribed
    await new Promise((r) => setTimeout(r, 50)); // let the store commit those segments
    const latest = latestRef.current.find((l) => l.id === id);
    if (latest) processLecture(latest, replyLang ?? "hi-IN", updateLecture);
  }

  if (!replyLang) return <Onboarding />;
  if (["live", "notes", "ask"].includes(screen) && !active) return <HomeScreen />;
  switch (screen) {
    case "lectures":
      return <LecturesScreen />;
    case "tasks":
      return <TasksScreen />;
    case "live":
      return <LiveClassScreen key={active!.id} lecture={active!} onStop={stopLecture} isStopCommand={isStopCommand} />;
    case "notes":
      return <NotesScreen key={active!.id} lecture={active!} />;
    case "ask":
      return <AskScreen key={active!.id} lecture={active!} />;
    case "home":
    default:
      return <HomeScreen />;
  }
}

export default function Page() {
  return (
    <StoreProvider>
      <Screens />
    </StoreProvider>
  );
}
