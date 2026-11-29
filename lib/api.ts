"use client";

import { useEffect, useState } from "react";
import type { ApiError } from "./types";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** POST JSON (or FormData) to one of our routes. Never throws: offline and key errors come back as values. */
export async function api<T>(path: string, body: unknown, signal?: AbortSignal): Promise<ApiResult<T>> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, error: { error: "upstream_failed", message: "You're offline. Connect to the internet and try again." } };
  }
  try {
    const isForm = body instanceof FormData;
    const res = await fetch(path, {
      method: "POST",
      headers: isForm ? undefined : { "content-type": "application/json" },
      body: isForm ? body : JSON.stringify(body),
      signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        error: json?.error ? (json as ApiError) : { error: "upstream_failed", message: `Server error (${res.status}).` },
      };
    }
    return { ok: true, data: json as T };
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return { ok: false, error: { error: "upstream_failed", message: "Couldn't reach the server. Check your internet." } };
  }
}

export interface CapStatus {
  provider: string;
  model: string;
  ready: boolean;
  envVar?: string;
}
export type Status = Record<"llm" | "stt" | "tts", CapStatus>;

let cached: Status | null = null;
let inflight: Promise<Status | null> | null = null;

export function loadStatus(): Promise<Status | null> {
  if (cached) return Promise.resolve(cached);
  inflight ??= fetch("/api/status")
    .then((r) => (r.ok ? r.json() : null))
    .then((s: Status | null) => (cached = s))
    .catch(() => null)
    .finally(() => (inflight = null));
  return inflight;
}

/** Which keyed features work right now. null while loading. */
export function useStatus(): Status | null {
  const [s, setS] = useState<Status | null>(cached);
  useEffect(() => {
    let live = true;
    loadStatus().then((v) => live && setS(v));
    return () => {
      live = false;
    };
  }, []);
  return s;
}
