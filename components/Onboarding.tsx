"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { LANGUAGES, isDemoLang } from "@/lib/languages";
import { ASK_LANGUAGE, phrases } from "@/lib/phrases";
import { speak } from "@/lib/audio/speak";
import { findLanguageName } from "@/lib/voice/commands";
import { useVoice } from "@/lib/voice/useVoice";
import Bolu from "./Bolu";
import { LanguageTiles } from "./LanguagePicker";
import MicButton from "./MicButton";

/** First launch: "Aap kis bhasha mein baat karna chahenge?" Answer by voice or tap. */
export default function Onboarding() {
  const { setLang } = useStore();
  const voice = useVoice();
  const [picked, setPicked] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm(code: string) {
    setBusy(true);
    setPicked(code);
    await speak(phrases(code).langSet, code);
    setLang(code);
  }

  async function onMic() {
    if (voice.state === "listening") return voice.cancel();
    setHint(null);
    await speak(ASK_LANGUAGE, "hi-IN");
    const r = await voice.listen(null, 8);
    if (!r.ok) {
      if (r.reason !== "cancelled") setHint(r.reason === "no-speech" ? "Didn’t catch that. Tap a language below." : r.message);
      return;
    }
    setHeard(r.text);
    // A spoken language name wins; otherwise reply in whatever language they spoke.
    // Only the six best-supported languages are offered, and the demo allows just DEMO_LANGS.
    const top = (c: string | null | undefined) => (c && LANGUAGES.some((l) => l.top && l.code === c) ? c : null);
    const code = top(findLanguageName(r.text)) ?? top(r.language);
    if (isDemoLang(code)) return confirm(code);
    setHint(code ? "Only Hindi is available in this demo. Tap हिन्दी below." : "Didn’t catch the language. Tap हिन्दी below.");
  }

  return (
    <div className="flex min-h-dvh justify-center bg-white lg:items-center lg:bg-mist lg:p-8">
      <div className="flex w-full max-w-[560px] flex-col gap-5 px-5 pb-7 pt-5 lg:rounded-[32px] lg:border-2 lg:border-line lg:bg-white lg:p-10 lg:shadow-[0_6px_0_var(--color-line)]">
        <div className="flex items-center gap-3">
          <div className="track flex-1" aria-hidden="true">
            <span className="bg-violet" style={{ width: picked ? "100%" : "12%" }} />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Bolu pose={voice.state === "listening" ? "listen" : picked ? "cheer" : "listen"} size={118} className="bob shrink-0" />
          <div className="bubble flex flex-col gap-1">
            <span className="text-lg font-extrabold leading-snug">Aap kis bhasha mein baat karna chahenge?</span>
            <span className="text-sm font-semibold text-slate">Which language would you like to use?</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[20px] bg-mist px-3.5 py-3">
          <MicButton size="sm" state={voice.state} onClick={onMic} label="Say your language" />
          <span className="text-[15px] font-bold leading-snug">
            Tap and say <b>“Hindi”</b>. Or pick it below.
          </span>
        </div>
        {heard && <div className="bubble-me self-end text-[15px]">“{heard}”</div>}
        {hint && <p className="text-center text-sm font-bold text-rose-dark">{hint}</p>}

        <LanguageTiles value={picked} onPick={setPicked} />

        <div className="flex-1" />
        <p className="text-center text-xs font-semibold text-slate">No sign-in. Everything stays in this browser tab, and reloading clears it.</p>
        <button disabled={!picked || busy} onClick={() => picked && confirm(picked)} className="btn btn-primary w-full">
          Continue
        </button>
      </div>
    </div>
  );
}
