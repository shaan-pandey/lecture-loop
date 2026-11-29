"use client";

// In-memory app state. Deliberately NOT persisted: reloading the page deletes everything
// (the UI warns about this) and brings back the preloaded DBMS lecture. No login, no server-side storage.

import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from "react";
import type { Lecture, Screen } from "./types";
import { buildDemoLecture } from "./demo";

interface State {
  replyLang: string | null; // null until the first-launch language question is answered
  lectures: Lecture[];
  screen: Screen;
  activeId: string | null;
  askMode: "doubt" | "quiz";
}

type Action =
  | { type: "setLang"; code: string }
  | { type: "addLecture"; lecture: Lecture }
  | { type: "updateLecture"; id: string; fn: (l: Lecture) => Lecture }
  | { type: "deleteLecture"; id: string }
  | { type: "go"; screen: Screen; id?: string | null; askMode?: "doubt" | "quiz" };

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "setLang":
      return { ...state, replyLang: a.code };
    case "addLecture":
      return { ...state, lectures: [a.lecture, ...state.lectures.filter((l) => l.id !== a.lecture.id)] };
    case "updateLecture":
      return { ...state, lectures: state.lectures.map((l) => (l.id === a.id ? a.fn(l) : l)) };
    case "deleteLecture":
      return {
        ...state,
        lectures: state.lectures.filter((l) => l.id !== a.id),
        activeId: state.activeId === a.id ? null : state.activeId,
        screen: state.activeId === a.id ? "home" : state.screen,
      };
    case "go":
      return {
        ...state,
        screen: a.screen,
        activeId: a.id === undefined ? state.activeId : a.id,
        askMode: a.askMode ?? state.askMode,
      };
  }
}

interface Store extends State {
  active: Lecture | null;
  setLang: (code: string) => void;
  addLecture: (l: Lecture) => void;
  updateLecture: (id: string, fn: (l: Lecture) => Lecture) => void;
  deleteLecture: (id: string) => void;
  go: (screen: Screen, id?: string | null, askMode?: "doubt" | "quiz") => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, (): State => ({
    replyLang: null,
    lectures: [buildDemoLecture()], // the last recorded class
    screen: "home",
    activeId: null,
    askMode: "doubt",
  }));

  const setLang = useCallback((code: string) => dispatch({ type: "setLang", code }), []);
  const addLecture = useCallback((lecture: Lecture) => dispatch({ type: "addLecture", lecture }), []);
  const updateLecture = useCallback(
    (id: string, fn: (l: Lecture) => Lecture) => dispatch({ type: "updateLecture", id, fn }),
    [],
  );
  const deleteLecture = useCallback((id: string) => dispatch({ type: "deleteLecture", id }), []);
  const go = useCallback(
    (screen: Screen, id?: string | null, askMode?: "doubt" | "quiz") => dispatch({ type: "go", screen, id, askMode }),
    [],
  );

  const value = useMemo<Store>(
    () => ({
      ...state,
      active: state.lectures.find((l) => l.id === state.activeId) ?? null,
      setLang,
      addLecture,
      updateLecture,
      deleteLecture,
      go,
    }),
    [state, setLang, addLecture, updateLecture, deleteLecture, go],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}
