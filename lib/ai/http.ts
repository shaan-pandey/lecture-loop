import "server-only";

import { NextResponse } from "next/server";
import { APICallError, NoObjectGeneratedError } from "ai";
import { KeyNotSetError } from "./providers";
import type { ApiError } from "../types";

export function fail(status: number, body: ApiError) {
  return NextResponse.json(body, { status });
}

/** Turn any thrown error into a clear JSON error the UI can show. Never leaks stack traces. */
export function handleError(e: unknown) {
  if (e instanceof KeyNotSetError) {
    return fail(503, {
      error: "key_not_set",
      message: `Key not set: add ${e.envVar} to .env to enable this feature.`,
      provider: e.provider,
    });
  }
  if (NoObjectGeneratedError.isInstance(e)) {
    return fail(502, { error: "invalid_output", message: "The AI gave an answer we couldn't read. Please try again." });
  }
  if (APICallError.isInstance(e)) {
    const s = e.statusCode ?? 502;
    const message =
      s === 401 || s === 403
        ? "The API key was rejected. Check the key in .env."
        : s === 402 || s === 429
          ? "The AI provider is out of credits or busy. Try again in a minute."
          : "The AI provider had a problem. Please try again.";
    console.error("[ai] upstream error", s, e.message);
    return fail(502, { error: "upstream_failed", message });
  }
  console.error("[ai] unexpected error", e);
  return fail(500, { error: "upstream_failed", message: "Something went wrong. Please try again." });
}

// Simple per-IP limiter. Keys live on the server of a public URL, so this stops one visitor
// from burning all the credits. Per-instance memory only: good enough for an MVP.
const hits = new Map<string, number[]>();

export function rateLimited(req: Request): Response | null {
  const limit = Number(process.env.RATE_LIMIT_PER_MIN ?? 40);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  if (recent.length > limit) {
    return fail(429, { error: "rate_limited", message: "Too many requests. Wait a minute and try again." });
  }
  return null;
}
