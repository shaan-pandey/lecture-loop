"use client";

import { useStatus, type Status } from "@/lib/api";
import Bolu from "./Bolu";

const LABEL: Record<keyof Status, string> = {
  stt: "Live transcription & voice commands",
  llm: "Notes, terms, doubts & quiz",
  tts: "Natural Indian voice replies",
};

/** Lists features that are off because a key is missing. Hidden when everything is set. */
export default function KeyBanner({ only }: { only?: (keyof Status)[] }) {
  const status = useStatus();
  if (!status) return null;
  const missing = (Object.keys(status) as (keyof Status)[]).filter((k) => !only || only.includes(k)).filter((k) => !status[k].ready);
  if (missing.length === 0) return null;
  return (
    <div className="card-flat flex gap-3 border-rose/30 bg-rose-soft p-3" role="status">
      <Bolu pose="oops" size={56} decorative />
      <div className="min-w-0 text-[13px] leading-snug text-rose-dark">
        <div className="text-sm font-black">Key not set: some features are off</div>
        <ul className="mt-1 space-y-0.5 font-semibold">
          {missing.map((k) => (
            <li key={k}>
              {LABEL[k]}: add <code className="rounded bg-white px-1 font-mono text-[12px]">{status[k].envVar ?? `${k.toUpperCase()}_PROVIDER`}</code>
              {k === "tts" && " (browser voice for now)"}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
