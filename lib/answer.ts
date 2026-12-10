import { renderCitedAnswer } from "./citations";
import type { Source } from "./types";

/**
 * Mock answer generator (demo mode): composes an answer purely from the
 * retrieved chunks, one sentence per chunk, each with an inline citation.
 * It never invents facts — if there are no sources, it says so.
 * Used when no LLM key is configured; the real-LLM path lives in the
 * chat route and uses the Vercel AI SDK with the same sources.
 */
export function mockAnswer(sources: Source[]): string {
  if (sources.length === 0) {
    return "I couldn't find anything in the documentation that answers that. Try asking about getting started, pricing, sync, search, sharing, or keyboard shortcuts.";
  }

  const sentences = sources.map((source, i) => {
    // Take the first 1–2 sentences of the chunk as the evidence sentence.
    const match = source.text.match(/[^.!?]+[.!?]+/g) ?? [source.text];
    const text = match.slice(0, 2).join(" ").trim();
    return { text, sourceIndex: i };
  });

  const intro =
    sources.length === 1
      ? "Here's what the documentation says:"
      : `Here's what the documentation says, from ${sources.length} sources:`;
  return `${intro} ${renderCitedAnswer(sentences)}`;
}
