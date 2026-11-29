# Lecture Loop

### A learning companion that speaks the way India learns.

**Live demo: [trylectureloop.vercel.app](https://trylectureloop.vercel.app/)** · Built for *India Runs on Voice* (Scaler × Wispr Flow), Round 2.

Lecture Loop is a voice-first AI companion that helps students understand lectures, clear doubts, stay on top of academic deadlines and prepare for exams, at their own pace, in their own language.

![Lecture Loop home screen on desktop](docs/screenshots/desktop-home.png)

## The problem

**Everything in class is said once, out loud.** In mixed language, too:

> *"Is table ko 3NF mein le jao, transitive dependency hatao."*
> *"Kal 2 baje test hai."*
> *"Friday tak submit karna."*

- **Incomplete notes.** More time goes into writing than understanding, and students fall behind.
- **Unanswered doubts.** Teachers sometimes use technical words without explaining them, and asking in front of the whole class feels hard.
- **Missed instructions.** Was the test tomorrow? What time did the professor say?
- **Difficult revision.** Half-finished notes don't help much with concepts you never fully understood.

Once class ends, students are largely on their own. The problem isn't just capturing what was taught. It's having the support to actually learn from it.

**Who has this problem:** college students in tier-2 and tier-3 Indian cities, on budget Android phones and patchy internet, who mix a regional language with English mid-sentence.

## Why voice

**India doesn't learn in one language. Why should its learning tools expect it to?**

Students switch languages while thinking, speaking and learning. Most learning tools are still typing-led or built around one language. On Lecture Loop, voice isn't a feature. It's the interface.

- **Speak naturally:** no perfect prompt to write, no unfamiliar terms to type.
- **Mix languages freely:** switch between English and your language mid-sentence. The transcript keeps it as spoken.
- **Learn conversationally:** ask follow-ups, listen to explanations and answer quizzes aloud.
- **Ask without hesitation:** a private, patient companion, so going back to the basics never feels awkward.

Meet **Bolu**, a lavender baby elephant: big ears to listen, and elephants never forget.

*Not just a transcription tool. Not just a generic AI tutor. A companion that knows what happened in your classroom.*

## What it does

| | |
|---|---|
| 🎙️ **Live class capture** | Records the class, cuts the audio at natural pauses and transcribes each chunk in code-mixed mode, so Hinglish stays Hinglish. Silence is never sent. Words it can't hear are marked `[unclear]`, never guessed. |
| 📒 **Cornell notes** | Key questions on the left, bullet notes on the right, a 3-line summary at the bottom. One tap switches between *As spoken* and the student's language (हिन्दी, বাংলা, मराठी, తెలుగు, தமிழ், English). |
| 💡 **Terms** | Technical words the teacher used *without explaining*, each with a two-line explanation and the timestamp where it was said. |
| 📅 **Tests and homework** | "Kal 2 baje test hai" and "Monday tak submit karna" are caught and the real date is worked out from the lecture date. They go straight to the calendar with no popup. If subah or dopahar wasn't said, the time is guessed (8–11 → morning, 12–7 → afternoon). Each task can be removed with one tap. |
| 🙋 **Doubts by voice** | *"Ma'am ne normalization ke baare mein kya bola?"* is answered out loud from that lecture only, with the transcript line and timestamp. Anything the class didn't cover is clearly labelled **Not from class**. |
| 🧠 **Spoken quiz** | Five questions read aloud. Answer with "B", "doosra wala" or the answer itself; Bolu tells you if you were right, explains, and shows a score at the end. |
| ✍️ **Fix the transcript** | Click any word in the transcript to correct it. |

Voice is the main way to use the app, but every voice action also has a button.

## Screenshots

### Desktop

| Cornell notes, as spoken | Same notes in Hindi |
|---|---|
| ![Cornell notes in Hinglish with the transcript on the right](docs/screenshots/desktop-notes.png) | ![Cornell notes translated to Hindi](docs/screenshots/desktop-notes-hindi.png) |

| Doubt answered from class, with timestamp | Doubt the class didn't cover |
|---|---|
| ![Doubt answered with a quote and timestamp from the lecture](docs/screenshots/desktop-doubt.png) | ![Answer labelled Not from class](docs/screenshots/desktop-doubt-not-from-class.png) |

| Live class: transcript and deadlines as they're heard | Tests and homework |
|---|---|
| ![Live class screen with transcript and a spotted deadline](docs/screenshots/desktop-live.png) | ![Tests and homework added to Google Calendar](docs/screenshots/desktop-tasks.png) |

### Phone

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-language.png" width="200" alt="Pick a language"><br><sub>Pick a language (tap or say it)</sub></td>
    <td align="center"><img src="docs/screenshots/phone-home.png" width="200" alt="Home"><br><sub>Home: tap Start, coming up, lectures</sub></td>
    <td align="center"><img src="docs/screenshots/phone-notes.png" width="200" alt="Cornell notes"><br><sub>Cornell notes</sub></td>
    <td align="center"><img src="docs/screenshots/phone-terms.png" width="200" alt="Terms"><br><sub>Terms the teacher didn't explain</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-tasks.png" width="200" alt="Tasks"><br><sub>Test and homework, in the calendar</sub></td>
    <td align="center"><img src="docs/screenshots/phone-transcript.png" width="200" alt="Transcript"><br><sub>Transcript, exactly as spoken</sub></td>
    <td align="center"><img src="docs/screenshots/phone-quiz.png" width="200" alt="Quiz question"><br><sub>Spoken quiz</sub></td>
    <td align="center"><img src="docs/screenshots/phone-quiz-feedback.png" width="200" alt="Quiz feedback"><br><sub>Instant feedback with the reason</sub></td>
  </tr>
</table>

## How a lecture flows

```mermaid
flowchart LR
    A[🎙️ Classroom audio] -->|16 kHz WAV chunks,<br/>cut at pauses| B[Sarvam saaras:v4<br/>speech-to-text]
    B -->|transcript only,<br/>code-mixed| C[(Transcript<br/>in the browser)]
    C -->|Stop notes| D[OpenAI<br/>notes · terms · tasks]
    D --> E[Cornell notes]
    D --> F[Terms]
    D --> G[Tests & homework<br/>→ calendar]
    C -->|student asks| H[OpenAI<br/>doubt answer / quiz]
    H --> I[ElevenLabs<br/>Bolu's voice]
    I --> J[🔊 Spoken reply]
```

1. **During class** the browser records audio and sends one chunk at every natural pause (every 8–25 s). Sarvam returns the text exactly as spoken. If the internet drops, chunks queue up and are sent when it comes back.
2. **When you stop notes**, the whole transcript goes to OpenAI once, which returns Cornell notes, terms and tasks as validated JSON. Code (not the model) works out the real dates.
3. **After class**, doubts and quiz questions go to OpenAI with the lecture transcript, and Bolu speaks the answer with ElevenLabs.

## Which AI does what

| Job | Provider | Model | Why |
|---|---|---|---|
| Class transcript and voice commands | **Sarvam** | `saaras:v4` (code-mix mode) | Best at Indian languages and code-mixed speech. It only transcribes: no translation, no summaries. |
| Notes, terms, tasks, doubts, quiz, command fallback | **OpenAI** | `gpt-6.1-terra` (low reasoning effort) | Strong structured output for notes and grounded answers. |
| Bolu's spoken replies | **ElevenLabs** | `eleven_v4_turbo` | Natural, low-latency voice that speaks all six languages. |

Every provider is swappable with environment variables only ([`lib/ai/providers.ts`](lib/ai/providers.ts)). For example `LLM_PROVIDER=sarvam` runs the text AI on `sarvam-105b`, and `TTS_PROVIDER=sarvam` switches Bolu back to Sarvam's `bulbul` voices.

## Run it

**With Docker:**

```bash
docker compose up --build
```

Open **http://localhost:3000** for the landing page, or **http://localhost:3000/app** for the app itself.

**Without Docker** (Node 20.9 or newer):

```bash
npm install
npm run dev
```

No keys are needed for the app to start. Add them to unlock the live features:

```bash
cp .env.example .env.local
```

Then fill in `SARVAM_API_KEY`, `OPENAI_API_KEY` and `ELEVENLABS_API_KEY` (use `.env` instead of `.env.local` for Docker). Features whose key is missing show a **Key not set** message, and nothing crashes.

**Pre-recorded voice lines.** Every fixed line Bolu says about the preloaded lecture is recorded once into `public/demo-audio/`, so it costs nothing to replay and works without keys. After changing that text (`data/demo-lecture.json` or `lib/phrases.ts`), record the missing lines:

```bash
npm run demo:audio
```

After switching Bolu's voice (for example from Sarvam to ElevenLabs), re-record all 49 lines (about $0.17 on ElevenLabs):

```bash
npm run demo:audio -- --force
```

## Environment variables

All optional. Copy `.env.example` to `.env` (Docker) or `.env.local` (`npm run dev`).

| Variable | Used for | Default |
|---|---|---|
| `SARVAM_API_KEY` | Speech-to-text: the live class transcript and voice commands | — |
| `OPENAI_API_KEY` | Notes, terms, tasks, doubt answers, quiz, command fallback | — |
| `ELEVENLABS_API_KEY` | Bolu's spoken replies | — |
| `ELEVENLABS_VOICE_ID` | Which ElevenLabs voice Bolu uses (an Indian male voice suits him) | premade "Liam" |
| `LLM_PROVIDER` / `LLM_MODEL` | Text AI: `openai` or `sarvam` | `openai` / `gpt-6.1-terra` |
| `STT_PROVIDER` / `STT_MODEL` | Speech-to-text: `sarvam` or `openai` | `sarvam` / `saaras:v4` |
| `TTS_PROVIDER` / `TTS_MODEL` | Voice: `elevenlabs`, `sarvam`, `openai` or `browser` | `elevenlabs` / `eleven_v4_turbo` |
| `RATE_LIMIT_PER_MIN` | Per-IP limit on the AI routes | `40` |

Without a voice key, Bolu falls back to the browser's built-in voice.

## How it works

- **One site, two parts.** `/` is a static landing page (`public/landing/`, served by a rewrite in [`next.config.ts`](next.config.ts)) and `/app` is the app. Every "Open the app" button on the landing page goes to `/app`.
- **Next.js 16 (App Router), TypeScript, Tailwind v4.** Next's `standalone` output means the same code runs on Vercel's free tier and in a single Docker container on port 3000.
- **Vercel AI SDK** with `sarvam-ai-sdk`, `@ai-sdk/openai` and `@ai-sdk/elevenlabs`. [`lib/ai/providers.ts`](lib/ai/providers.ts) picks the provider for each capability from environment variables.
- **Chunked transcription.** The browser records 16 kHz WAV and cuts a chunk at each pause. Each chunk goes to `/api/transcribe`, which calls Sarvam in `codemix` mode. Sarvam's realtime WebSocket needs a key in a header, which browsers can't send and Vercel can't proxy, so chunked REST is the design that works everywhere.
- **Voice commands.** A fast keyword matcher handles Hinglish and the six languages ([`lib/voice/commands.ts`](lib/voice/commands.ts)). Anything it can't match goes to the LLM (`/api/intent`), which leads to a *"Did you mean…?"* question. After two misses, buttons appear.
- **Dates.** The AI extracts what the teacher said ("kal 2 baje", "Monday tak"); code works out the actual date from the lecture date ([`lib/dates.ts`](lib/dates.ts)), because models get weekday arithmetic wrong. A missing subah/dopahar is resolved in [`lib/calendar.ts`](lib/calendar.ts).
- **Validated output.** Every LLM response (notes, terms, tasks, quiz, doubt answers) is checked against zod schemas ([`lib/ai/schemas.ts`](lib/ai/schemas.ts)) before it is shown, and retried once if invalid.
- **Grounded doubts.** Doubt answers use only the lecture transcript and point to the 1–3 transcript lines (with timestamps) that answer the question. If the lecture doesn't cover it, Bolu says so in one sentence and adds a short general explanation, labelled *Not from class*.
- **Storage.** In memory only, with no sign-in. Reloading the page clears everything (and brings back the preloaded DBMS lecture). The app says so on screen.

### API routes

| Route | Purpose |
|---|---|
| `GET /api/status` | Which keyed features are available (never exposes keys) |
| `POST /api/transcribe` | One audio chunk → code-mixed text with timestamps (Sarvam) |
| `POST /api/notes` | Transcript → Cornell notes, terms and tasks; or translate notes (OpenAI) |
| `POST /api/doubt` | Answer a doubt from the lecture transcript (OpenAI) |
| `POST /api/quiz` | Generate 5 MCQs, or grade a spoken answer (OpenAI) |
| `POST /api/intent` | Fallback for voice commands the keyword matcher missed (OpenAI) |
| `POST /api/speak` | Text → speech (mp3) in the reply language (ElevenLabs) |

## Project structure

```
app/
  app/page.tsx          The app at /app: screen switcher (onboarding, home, lectures, live, notes, ask, tasks)
  api/                  The seven routes above
components/
  Onboarding.tsx        First-launch language question (voice or tap)
  HomeScreen.tsx        "Aaj kaunsi class hai?", mic, coming up, lectures
  LiveClassScreen.tsx   Recording, live transcript, deadlines heard
  NotesScreen.tsx       Cornell notes, terms, tasks, transcript
  AskScreen.tsx         Doubt chat and the spoken quiz
  TasksScreen.tsx       All tests and homework
  Bolu.tsx              The mascot (five poses, one SVG)
lib/
  ai/                   Providers, LLM helpers, zod schemas, error handling
  audio/                Recorder (16 kHz WAV), speech playback
  voice/                Keyword command matcher, listen hook
  phrases.ts            Bolu's replies in the six languages
  dates.ts, calendar.ts Deadline maths and AM/PM guessing
  demo.ts               The preloaded DBMS lecture
  store.tsx             In-memory app state
data/demo-lecture.json  The DBMS lecture: transcript, notes, terms, tasks, quiz, doubts
public/landing/         The landing page served at / (static HTML + CSS; a rewrite in next.config.ts)
public/demo-audio/      Pre-recorded voice lines for that lecture
scripts/gen-demo-audio.mts  Records those lines
```
