"use client";

/** What Bolu said and what it heard, always shown as text too. */
export default function VoiceBubble({ said, heard, hint }: { said?: string | null; heard?: string | null; hint?: string | null }) {
  if (!said && !heard && !hint) return null;
  return (
    <div className="flex w-full flex-col gap-2" aria-live="polite">
      {heard && <div className="bubble-me max-w-[85%] self-end text-[15px]">“{heard}”</div>}
      {said && <div className="bubble max-w-[90%] whitespace-pre-line text-[15px]">{said}</div>}
      {hint && <p className="text-center text-sm font-bold text-rose-dark">{hint}</p>}
    </div>
  );
}
