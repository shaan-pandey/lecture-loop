// Stable file name for a pre-recorded line: FNV-1a hash of "lang|text".
// Shared by the browser (lib/audio/speak.ts) and scripts/gen-demo-audio.mts, so both agree.
export function audioKey(lang: string, text: string): string {
  const s = `${lang}|${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
