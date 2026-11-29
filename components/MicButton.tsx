"use client";

import Icon from "./Icon";

interface Props {
  state: "idle" | "listening" | "thinking";
  onClick: () => void;
  size?: "xl" | "lg" | "md" | "sm";
  label?: string;
  halo?: boolean;
}

const DIM = { xl: 112, lg: 104, md: 60, sm: 52 };

/** The hero control. Violet idle, rose with pulsing rings while listening, dots while thinking. */
export default function MicButton({ state, onClick, size = "lg", label, halo }: Props) {
  const d = DIM[size];
  const icon = Math.round(d * 0.44);
  const bg =
    state === "listening"
      ? "bg-rose mic-live"
      : state === "thinking"
        ? "bg-muted shadow-[0_6px_0_var(--color-slate)]"
        : `bg-violet hover:brightness-105 ${halo ? "shadow-[0_6px_0_var(--color-violet-dark),0_0_0_12px_var(--color-violet-soft)]" : "shadow-[0_6px_0_var(--color-violet-dark)]"}`;
  return (
    <button
      onClick={onClick}
      aria-label={label ?? (state === "listening" ? "Stop listening" : "Tap to speak")}
      aria-pressed={state === "listening"}
      style={{ width: d, height: d }}
      className={`${bg} flex shrink-0 items-center justify-center rounded-full text-white transition active:translate-y-1`}
    >
      {state === "thinking" ? (
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="dot h-2.5 w-2.5 rounded-full bg-white" />
          <span className="dot h-2.5 w-2.5 rounded-full bg-white" />
          <span className="dot h-2.5 w-2.5 rounded-full bg-white" />
        </span>
      ) : (
        <Icon glyph="mic" size={icon} />
      )}
    </button>
  );
}
