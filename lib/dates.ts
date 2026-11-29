// Deterministic resolution of the relative dates Indian teachers use ("kal", "parson",
// "Monday tak", "शुक्रवार तक"). The LLM extracts the phrase; code does the calendar maths,
// because models get weekday arithmetic wrong.

const DAY_WORDS: [number, string[]][] = [
  [0, ["sunday", "ravivar", "itwar", "रविवार", "इतवार", "রবিবার", "ஞாயிறு", "ఆదివారం", "रविवारी"]],
  [1, ["monday", "somvar", "सोमवार", "সোমবার", "திங்கள்", "సోమవారం", "सोमवारी"]],
  [2, ["tuesday", "mangalvar", "मंगलवार", "মঙ্গলবার", "செவ்வாய்", "మంగళవారం", "मंगळवारी"]],
  [3, ["wednesday", "budhvar", "बुधवार", "বুধবার", "புதன்", "బుధవారం", "बुधवारी"]],
  [4, ["thursday", "guruvar", "brihaspativar", "गुरुवार", "বৃহস্পতিবার", "வியாழன்", "గురువారం", "गुरुवारी"]],
  [5, ["friday", "shukravar", "शुक्रवार", "শুক্রবার", "வெள்ளி", "శుక్రవారం", "शुक्रवारी"]],
  [6, ["saturday", "shanivar", "शनिवार", "শনিবার", "சனி", "శనివారం", "शनिवारी"]],
];

function iso(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Returns YYYY-MM-DD for a relative phrase, or null when the phrase has no relative-day word. */
export function resolveRelativeDate(phrase: string, lectureDate: Date): string | null {
  const t = ` ${phrase.toLowerCase()} `;
  const d = new Date(lectureDate);
  d.setHours(0, 0, 0, 0);
  const has = (words: string[]) => words.some((w) => new RegExp(`(^|[\\s,.])${w}([\\s,.]|$)`, "u").test(t));
  if (has(["parson", "parso", "परसों", "day after tomorrow"])) {
    d.setDate(d.getDate() + 2);
    return iso(d);
  }
  if (has(["kal", "kall", "कल", "tomorrow", "kaal", "আগামীকাল", "நாளை", "రేపు", "उद्या"])) {
    d.setDate(d.getDate() + 1);
    return iso(d);
  }
  if (has(["aaj", "aj", "आज", "today", "আজ", "இன்று", "ఈరోజు", "आजच"])) return iso(d);
  for (const [dow, words] of DAY_WORDS) {
    if (has(words)) {
      const next = has(["next", "agle", "agla", "अगले"]) ? 7 : 0;
      const diff = ((dow - d.getDay() + 7) % 7 || 7) + next; // "Monday tak" on a Monday means next week
      d.setDate(d.getDate() + diff);
      return iso(d);
    }
  }
  return null;
}
