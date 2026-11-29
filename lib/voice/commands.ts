// Fast, free keyword matcher for voice commands in the top languages (+ Hinglish/Tanglish).
// Only phrases it can't match go to the LLM (/api/intent).

export type Intent = "start_class" | "stop_class" | "yes" | "no" | "am" | "pm" | "quiz" | "doubt" | "language";

export interface Command {
  intent: Intent;
  subject?: string;
  option?: number; // quiz answer A-D -> 0-3
  lang?: string; // for "language"
}

/** Lowercase, drop punctuation (keep letters/marks of every script), split into words. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

const has = (words: string[], list: string[]) => words.some((w) => list.includes(w));
const hasPhrase = (text: string, list: string[]) => list.some((p) => text.includes(p));

const START = ["start", "shuru", "suru", "chalu", "begin", "शुरू", "शुरु", "सुरू", "चालू", "শুরু", "ప్రారంభించు", "మొదలుపెట్టు", "స్టార్ట్", "தொடங்கு", "ஆரம்பி", "ஸ்டார்ட்", "aarambi", "modalupettu", "स्टार्ट"];
const STOP = ["stop", "band", "khatam", "end", "बंद", "ख़तम", "खतम", "स्टॉप", "थांबवा", "थांब", "থামাও", "বন্ধ", "ఆపు", "ఆపండి", "ஸ்டாப்", "நிறுத்து", "நிறுத்துங்கள்", "niruthu", "aapu"];
const YES = ["haan", "han", "haa", "ha", "hanji", "yes", "yeah", "yep", "ok", "okay", "theek", "thik", "sure", "kar", "karo", "हाँ", "हां", "हा", "हो", "ठीक", "ओके", "হ্যাঁ", "হাঁ", "ঠিক", "অবশ্যই", "అవును", "సరే", "ஆமா", "ஆம்", "சரி", "aama", "sari", "avunu", "sare", "ho"];
const NO = ["nahi", "nahin", "nai", "na", "no", "nope", "mat", "nako", "नहीं", "नही", "ना", "नको", "না", "নাহ", "వద్దు", "లేదు", "కాదు", "இல்லை", "வேண்டாம்", "vendam", "illa", "illai", "vaddu", "ledu"];
const AM = ["am", "subah", "morning", "सुबह", "सकाळी", "সকাল", "ఉదయం", "காலை", "kaalai", "udayam", "sakal"];
const PM = ["pm", "dopahar", "shaam", "afternoon", "evening", "दोपहर", "शाम", "दुपारी", "संध्याकाळी", "দুপুর", "বিকেল", "সন্ধ্যা", "మధ్యాహ్నం", "సాయంత్రం", "மதியம்", "மாலை", "madhiyam", "maalai"];
const QUIZ = ["quiz", "क्विज़", "क्विज", "ক্যুইজ", "কুইজ", "క్విజ్", "வினாடி", "குயிஸ்", "test me", "revise"];

// Subject names as students say them, mapped to a display name.
const SUBJECTS: [string, string[]][] = [
  ["Physics", ["physics", "fizix", "physic", "फिजिक्स", "फ़िज़िक्स", "भौतिकी", "ফিজিক্স", "পদার্থবিদ্যা", "ఫిజిక్స్", "భౌతిక", "பிசிக்ஸ்", "இயற்பியல்", "भौतिकशास्त्र"]],
  ["Chemistry", ["chemistry", "kemistry", "केमिस्ट्री", "रसायन", "কেমিস্ট্রি", "রসায়ন", "కెమిస్ట్రీ", "రసాయన", "கெமிஸ்ட்ரி", "வேதியியல்", "रसायनशास्त्र"]],
  ["Maths", ["maths", "math", "mathematics", "ganit", "मैथ्स", "गणित", "ম্যাথস", "গণিত", "మ్యాథ్స్", "గణితం", "கணிதம்", "மேத்ஸ்"]],
  ["Biology", ["biology", "bio", "बायोलॉजी", "जीवविज्ञान", "জীববিজ্ঞান", "বায়োলজি", "బయాలజీ", "జీవశాస్త్రం", "உயிரியல்", "பயாலஜி", "जीवशास्त्र"]],
  ["History", ["history", "itihas", "हिस्ट्री", "इतिहास", "ইতিহাস", "చరిత్ర", "வரலாறு"]],
  ["Economics", ["economics", "eco", "अर्थशास्त्र", "इकोनॉमिक्स", "অর্থনীতি", "అర్థశాస్త్రం", "பொருளாதாரம்"]],
  ["DBMS", ["dbms", "database", "databases", "sql", "डीबीएमएस", "डेटाबेस", "ডিবিএমএস", "డీబీఎంఎస్", "டிபிஎம்எஸ்"]],
  ["Computer Science", ["computer", "cs", "programming", "कंप्यूटर", "কম্পিউটার", "కంప్యూటర్", "கணினி"]],
  ["English", ["english", "अंग्रेजी", "अंग्रेज़ी", "ইংরেজি", "ఇంగ్లీష్", "ஆங்கிலம்"]],
  ["Hindi", ["hindi", "हिंदी", "हिन्दी"]],
  ["Geography", ["geography", "भूगोल", "ভূগোল", "భూగోళం", "புவியியல்"]],
  ["Accounts", ["accounts", "accountancy", "लेखा", "अकाउंट्स"]],
];

const CLASS_WORDS = ["class", "notes", "note", "lecture", "क्लास", "नोट्स", "লেকচার", "ক্লাস", "নোটস", "క్లాస్", "నోట్స్", "கிளாஸ்", "நோட்ஸ்", "वर्ग"];

export function findSubject(text: string): string | undefined {
  const words = tokens(text);
  for (const [name, aliases] of SUBJECTS) if (aliases.some((a) => words.includes(a) || text.toLowerCase().includes(a))) return name;
  // Fallback: the word right before "class/notes", e.g. "Sanskrit class shuru karo"
  const i = words.findIndex((w) => CLASS_WORDS.includes(w));
  if (i > 0 && !START.includes(words[i - 1]) && !STOP.includes(words[i - 1])) {
    const w = words[i - 1];
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  return undefined;
}

// Language names a user might say on first launch.
const LANG_NAMES: [string, string[]][] = [
  ["hi-IN", ["hindi", "hinglish", "हिंदी", "हिन्दी"]],
  ["bn-IN", ["bengali", "bangla", "বাংলা"]],
  ["mr-IN", ["marathi", "मराठी"]],
  ["te-IN", ["telugu", "తెలుగు"]],
  ["ta-IN", ["tamil", "tanglish", "தமிழ்"]],
  ["en-IN", ["english", "अंग्रेजी", "इंग्लिश"]],
];

export function findLanguageName(text: string): string | undefined {
  const words = tokens(text);
  for (const [code, names] of LANG_NAMES) if (has(words, names)) return code;
  return undefined;
}

const OPTION_WORDS: string[][] = [
  ["a", "ए", "पहला", "pehla", "first", "one", "1", "ஏ", "ఏ", "এ"],
  ["b", "बी", "दूसरा", "doosra", "dusra", "second", "two", "2", "பி", "బీ", "বি"],
  ["c", "सी", "तीसरा", "teesra", "third", "three", "3", "சி", "సీ", "সি"],
  ["d", "डी", "चौथा", "chautha", "fourth", "four", "4", "டி", "డీ", "ডি"],
];

/** Quiz answers: "option B", "B", "doosra", or the option text itself. */
export function matchOption(text: string, options: string[]): number | undefined {
  const words = tokens(text);
  const lower = text.toLowerCase();
  // Prefer the option whose (longest) full text was spoken, e.g. "joule per kelvin" over "joule".
  let byText = -1;
  let best = 0;
  options.forEach((o, i) => {
    const ow = tokens(o).filter((w) => w.length > 2);
    const len = ow.join(" ").length;
    if (ow.length > 0 && ow.every((w) => lower.includes(w)) && len > best) {
      best = len;
      byText = i;
    }
  });
  if (byText >= 0) return byText;
  if (words.length <= 3) {
    for (let i = 0; i < OPTION_WORDS.length; i++) if (has(words, OPTION_WORDS[i])) return i;
  }
  return undefined;
}

/** Match a whole utterance to a command. Returns undefined when unsure. */
export function matchCommand(text: string, context: "home" | "confirm" | "ampm" | "live" = "home"): Command | undefined {
  const words = tokens(text);
  if (words.length === 0) return undefined;
  if (context === "ampm") {
    if (has(words, PM)) return { intent: "pm" };
    if (has(words, AM)) return { intent: "am" };
  }
  if (context === "confirm" || context === "ampm") {
    // "nahi" wins over "theek hai" if both appear ("nahi, theek hai rehne do")
    if (has(words, NO)) return { intent: "no" };
    if (has(words, YES)) return { intent: "yes" };
    return undefined;
  }
  if (has(words, STOP) && (has(words, CLASS_WORDS) || words.length <= 3)) return { intent: "stop_class" };
  if (context === "live") return undefined;
  if (hasPhrase(text.toLowerCase(), QUIZ)) return { intent: "quiz" };
  if (has(words, START) || (has(words, CLASS_WORDS) && findSubject(text))) {
    return { intent: "start_class", subject: findSubject(text) };
  }
  const lang = findLanguageName(text);
  if (lang && words.length <= 4) return { intent: "language", lang };
  return undefined;
}

/** True when a live-class chunk is just the student saying "Stop notes" / "notes band karo". */
export function isStopCommand(text: string): boolean {
  const words = tokens(text);
  return words.length <= 5 && matchCommand(text, "live")?.intent === "stop_class";
}
