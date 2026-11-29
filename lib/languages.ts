// Languages Lecture Loop understands. Speech-to-text (Sarvam saaras:v4) covers all of
// these; Sarvam's bulbul voices cover only those marked `voice: true`.
// `top: true` languages get hand-written UI phrases and command keywords.

export interface Language {
  code: string; // BCP-47 code Sarvam expects
  name: string; // English name
  native: string; // name in its own script
  voice: boolean; // has a Sarvam TTS voice
  top: boolean; // best-supported (phrases + command keywords)
}

export const LANGUAGES: Language[] = [
  { code: "hi-IN", name: "Hindi / Hinglish", native: "हिन्दी", voice: true, top: true },
  { code: "bn-IN", name: "Bengali", native: "বাংলা", voice: true, top: true },
  { code: "mr-IN", name: "Marathi", native: "मराठी", voice: true, top: true },
  { code: "te-IN", name: "Telugu", native: "తెలుగు", voice: true, top: true },
  { code: "ta-IN", name: "Tamil / Tanglish", native: "தமிழ்", voice: true, top: true },
  { code: "en-IN", name: "English (India)", native: "English", voice: true, top: true },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી", voice: true, top: false },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ", voice: true, top: false },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം", voice: true, top: false },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ", voice: true, top: false },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ", voice: true, top: false },
  { code: "as-IN", name: "Assamese", native: "অসমীয়া", voice: false, top: false },
  { code: "ur-IN", name: "Urdu", native: "اردو", voice: false, top: false },
  { code: "ne-IN", name: "Nepali", native: "नेपाली", voice: false, top: false },
  { code: "kok-IN", name: "Konkani", native: "कोंकणी", voice: false, top: false },
  { code: "mai-IN", name: "Maithili", native: "मैथिली", voice: false, top: false },
  { code: "sa-IN", name: "Sanskrit", native: "संस्कृतम्", voice: false, top: false },
  { code: "sd-IN", name: "Sindhi", native: "سنڌي", voice: false, top: false },
  { code: "ks-IN", name: "Kashmiri", native: "کٲشُر", voice: false, top: false },
  { code: "doi-IN", name: "Dogri", native: "डोगरी", voice: false, top: false },
  { code: "mni-IN", name: "Manipuri", native: "মৈতৈলোন্", voice: false, top: false },
  { code: "brx-IN", name: "Bodo", native: "बड़ो", voice: false, top: false },
  { code: "sat-IN", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", voice: false, top: false },
];

export const DEFAULT_LANG = "hi-IN";

/** Languages that can be picked in the public demo. The rest show greyed out. */
export const DEMO_LANGS: readonly string[] = ["hi-IN"];
export const isDemoLang = (code: string | null | undefined): code is string => !!code && DEMO_LANGS.includes(code);

export function getLanguage(code: string | null | undefined): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

/** Language used for spoken replies: the user's language if it has a voice, else Hindi. */
export function voiceLangFor(code: string): string {
  const lang = getLanguage(code);
  return lang.voice ? lang.code : DEFAULT_LANG;
}
