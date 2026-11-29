// Voice settings, shared by the /api/speak route and the pre-recording script.
//
// ElevenLabs (default for Bolu's replies): one male voice for every language, since Bolu is a boy.
// Pick any voice from your ElevenLabs account (an Indian male voice sounds best) and set
// ELEVENLABS_VOICE_ID; the default is the premade voice "Liam".
export const ELEVENLABS_MODEL = "eleven_v4_turbo";
export const ELEVENLABS_DEFAULT_VOICE = "TX3LPaxmHKxFdv7VOQHJ";
export const ELEVENLABS_LANG: Record<string, string> = {
  "hi-IN": "hi",
  "en-IN": "en",
  "bn-IN": "bn",
  "mr-IN": "mr",
  "te-IN": "te",
  "ta-IN": "ta",
};

export function elevenLabsVoice(): string {
  return process.env.ELEVENLABS_VOICE_ID?.trim() || ELEVENLABS_DEFAULT_VOICE;
}

// Sarvam bulbul (optional, TTS_PROVIDER=sarvam).
// ml-IN / od-IN have no bulbul:v4 voice yet, so they fall back to bulbul:v3.

export const TTS_MODEL = "bulbul:v4-flash";
export const TTS_SAMPLE_RATE = 24000;
export const TTS_PACE = 1;

export const SARVAM_VOICES: Record<string, string> = {
  "hi-IN": "aryaman_hi_ads",
  "en-IN": "simran_en_conversation",
  "bn-IN": "roopa_bn_conversational",
  "mr-IN": "ishita_mr_conversational",
  "te-IN": "pooja_te_conversation",
  "ta-IN": "vijay_ta_narration",
  "gu-IN": "pooja_gu_conversational",
  "kn-IN": "chaitra_kn_conversation",
  "pa-IN": "anand_pa_conversation",
};

/** Model + speaker for a language (v3 fallback for languages without a v4 voice). */
export function voiceFor(lang: string, model = TTS_MODEL): { model: string; speaker: string } {
  const speaker = SARVAM_VOICES[lang];
  return speaker ? { model, speaker } : { model: "bulbul:v3", speaker: "ritu" };
}
