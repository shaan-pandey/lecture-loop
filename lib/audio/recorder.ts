"use client";

// Mic capture with a simple energy-based voice activity detector (VAD).
//
// "lecture" mode: records continuously and cuts a chunk at a natural pause once the chunk
//   is long enough (8 s), or forcibly at 25 s (Sarvam's REST limit is 30 s). Chunks with no
//   speech are dropped so we never pay to transcribe silence.
// "utterance" mode: for voice commands. Waits for speech, stops after ~1.2 s of silence.

import { concat, encodeWav, resample } from "./wav";

export interface Chunk {
  wav: Blob;
  startSec: number; // offset from when recording started (pauses excluded)
  endSec: number;
  speechSec: number; // how much of the chunk had voice in it
}

export interface RecorderOptions {
  mode: "lecture" | "utterance";
  onChunk: (c: Chunk) => void;
  onLevel?: (level: number, speaking: boolean) => void; // 0..1, for a live meter
  onEnd?: (reason: "silence" | "stopped" | "no-speech" | "max") => void;
  minChunkSec?: number;
  maxChunkSec?: number;
  silenceSec?: number;
  noSpeechTimeoutSec?: number;
}

export class MicError extends Error {
  constructor(public kind: "denied" | "unsupported" | "no-device") {
    super(kind);
  }
}

export class Recorder {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: ScriptProcessorNode | null = null;
  private parts: Float32Array[] = [];
  private partSec = 0;
  private chunkStart = 0;
  private elapsed = 0;
  private silentFor = 0;
  private speechInChunk = 0;
  private heardSpeech = false;
  private noise = 0.005;
  private paused = false;
  private stopped = false;
  private opts: Required<Omit<RecorderOptions, "onLevel" | "onEnd">> & Pick<RecorderOptions, "onLevel" | "onEnd">;

  constructor(opts: RecorderOptions) {
    const lecture = opts.mode === "lecture";
    this.opts = {
      minChunkSec: lecture ? 8 : 0.4,
      maxChunkSec: lecture ? 25 : 15,
      silenceSec: lecture ? 0.6 : 1.2,
      noSpeechTimeoutSec: lecture ? Infinity : 7,
      ...opts,
    };
  }

  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new MicError("unsupported");
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (e) {
      const name = (e as DOMException).name;
      throw new MicError(name === "NotFoundError" ? "no-device" : "denied");
    }
    if (this.stopped) return this.release(); // stop() was called while waiting for permission
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    await this.ctx.resume();
    const src = this.ctx.createMediaStreamSource(this.stream);
    // ScriptProcessor is deprecated but works everywhere with zero extra files; fine for an MVP.
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    this.node.onaudioprocess = (ev) => this.onAudio(ev.inputBuffer.getChannelData(0));
    src.connect(this.node);
    this.node.connect(this.ctx.destination);
  }

  private onAudio(input: Float32Array) {
    if (this.stopped || this.paused || !this.ctx) return;
    const dt = input.length / this.ctx.sampleRate;
    let sum = 0;
    for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
    const rms = Math.sqrt(sum / input.length);
    const threshold = Math.max(0.012, this.noise * 3);
    const speaking = rms > threshold;
    if (!speaking) this.noise = this.noise * 0.95 + rms * 0.05; // track background noise
    this.opts.onLevel?.(Math.min(1, rms * 8), speaking);

    this.elapsed += dt;
    if (this.opts.mode === "utterance" && !this.heardSpeech && !speaking) {
      if (this.elapsed > this.opts.noSpeechTimeoutSec) this.finish("no-speech");
      // keep a short pre-roll so the first syllable isn't clipped
      this.parts.push(new Float32Array(input));
      this.partSec += dt;
      while (this.partSec > 0.5 && this.parts.length > 1) this.partSec -= this.parts.shift()!.length / this.ctx.sampleRate;
      return;
    }

    this.parts.push(new Float32Array(input));
    this.partSec += dt;
    if (speaking) {
      this.heardSpeech = true;
      this.silentFor = 0;
      this.speechInChunk += dt;
    } else {
      this.silentFor += dt;
    }

    if (this.opts.mode === "utterance") {
      if (this.silentFor >= this.opts.silenceSec) this.finish("silence");
      else if (this.partSec >= this.opts.maxChunkSec) this.finish("max");
      return;
    }
    const atPause = this.partSec >= this.opts.minChunkSec && this.silentFor >= this.opts.silenceSec;
    if (atPause || this.partSec >= this.opts.maxChunkSec) this.flush();
  }

  /** Emit the current chunk (if it contained speech) and start a new one. */
  flush() {
    if (!this.ctx || this.parts.length === 0) return;
    const rate = this.ctx.sampleRate;
    const samples = resample(concat(this.parts), rate);
    const chunk: Chunk = {
      wav: encodeWav(samples),
      startSec: this.chunkStart,
      endSec: this.chunkStart + this.partSec,
      speechSec: this.speechInChunk,
    };
    this.chunkStart += this.partSec;
    this.parts = [];
    this.partSec = 0;
    this.silentFor = 0;
    const hadSpeech = this.speechInChunk >= 0.3;
    this.speechInChunk = 0;
    if (hadSpeech) this.opts.onChunk(chunk);
  }

  pause() {
    this.flush();
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  private finish(reason: "silence" | "stopped" | "no-speech" | "max") {
    if (this.stopped) return;
    if (reason !== "no-speech") this.flush();
    this.stopped = true;
    this.release();
    this.opts.onEnd?.(reason);
  }

  stop() {
    this.finish("stopped");
  }

  private release() {
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.node = null;
    this.stream = null;
    this.ctx = null;
  }
}

export function micErrorMessage(e: unknown): string {
  if (e instanceof MicError) {
    if (e.kind === "denied") return "Microphone permission was blocked. Allow mic access in the browser's address bar, then try again.";
    if (e.kind === "no-device") return "No microphone found on this device.";
    return "This browser can't record audio. Try Chrome on Android or desktop.";
  }
  return "Couldn't start the microphone.";
}
