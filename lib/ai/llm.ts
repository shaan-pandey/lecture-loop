import "server-only";

import { generateText, NoObjectGeneratedError, Output } from "ai";
import type { z } from "zod";
import { getLLM } from "./providers";

// Notes and replies don't need deep reasoning; low effort keeps them fast and cheap.
// Ignored by non-OpenAI providers.
const FAST = { openai: { reasoningEffort: "low" } };

/**
 * Ask the configured LLM for JSON matching `schema`. The AI SDK validates the output with
 * zod; if the model returns something invalid we retry once before giving up, so the UI
 * never renders unvalidated data.
 */
export async function structured<T>(schema: z.ZodType<T>, system: string, prompt: string): Promise<T> {
  const model = getLLM(); // throws KeyNotSetError before any network call
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { output } = await generateText({
        model,
        system,
        prompt: attempt === 0 ? prompt : `${prompt}\n\nReturn ONLY valid JSON matching the schema.`,
        output: Output.object({ schema }),
        providerOptions: FAST,
        maxRetries: 1,
      });
      return output as T;
    } catch (e) {
      lastErr = e;
      if (!NoObjectGeneratedError.isInstance(e)) throw e;
    }
  }
  throw lastErr;
}

export async function plain(system: string, prompt: string): Promise<string> {
  const { text } = await generateText({ model: getLLM(), system, prompt, providerOptions: FAST, maxRetries: 1 });
  return text.trim();
}
