import type { Segment } from "./types";

/**
 * "[t=420] text" lines for the LLM. The marker is the line's start in plain seconds, so the
 * model can copy it straight into `t` / `timestamps` (it mangled mm:ss conversions).
 * Long classes are trimmed to a safe size, keeping the start and the end.
 */
export function transcriptForLLM(segments: Pick<Segment, "t" | "text" | "unclear">[], maxChars = 60000): string {
  const lines = segments.map((s) => `[t=${Math.round(s.t)}] ${s.unclear ? "[unclear]" : s.text}`);
  const all = lines.join("\n");
  if (all.length <= maxChars) return all;
  const half = Math.floor(maxChars / 2);
  return `${all.slice(0, half)}\n[... middle of lecture omitted ...]\n${all.slice(-half)}`;
}
