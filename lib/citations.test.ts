import { describe, expect, it } from "vitest";
import {
  citationLabel,
  parseCitations,
  renderCitedAnswer,
  toSources,
} from "@/lib/citations";
import { mockAnswer } from "@/lib/answer";
import type { ScoredChunk, Source } from "@/lib/types";

const sources: Source[] = [
  {
    chunkId: "pricing#0",
    docId: "pricing",
    docTitle: "Pricing and plans",
    docSlug: "pricing",
    chunkIndex: 0,
    text: "The Pro plan costs $8 per month.",
    score: 0.42,
  },
  {
    chunkId: "sync-and-offline#0",
    docId: "sync-and-offline",
    docTitle: "Sync and offline mode",
    docSlug: "sync-and-offline",
    chunkIndex: 0,
    text: "Sync uses end-to-end encryption.",
    score: 0.31,
  },
];

describe("citations", () => {
  it("labels citations 1-based", () => {
    expect(citationLabel(0)).toBe("[1]");
    expect(citationLabel(2)).toBe("[3]");
  });

  it("renders an answer with inline citations", () => {
    const answer = renderCitedAnswer([
      { text: "Pro costs $8 per month.", sourceIndex: 0 },
      { text: "Sync is encrypted.", sourceIndex: 1 },
    ]);
    expect(answer).toBe(
      "Pro costs $8 per month. [1] Sync is encrypted. [2]",
    );
  });

  it("parses citations back out of an answer", () => {
    const segments = parseCitations("Pro costs $8. [1] Sync is encrypted. [2]");
    const citations = segments.filter((s) => s.type === "citation");
    expect(citations).toHaveLength(2);
    expect(citations[0]).toEqual({
      type: "citation",
      text: "[1]",
      sourceIndex: 0,
    });
    expect(citations[1].sourceIndex).toBe(1);
    expect(segments.filter((s) => s.type === "text")).toHaveLength(2);
  });

  it("converts scored chunks to sources, preserving order and scores", () => {
    const scored: ScoredChunk[] = sources.map((s) => ({
      id: s.chunkId,
      docId: s.docId,
      docTitle: s.docTitle,
      docSlug: s.docSlug,
      index: s.chunkIndex,
      text: s.text,
      score: s.score,
    }));
    const out = toSources(scored);
    expect(out).toHaveLength(2);
    expect(out[0].chunkId).toBe("pricing#0");
    expect(out[0].score).toBe(0.42);
  });

  it("mock answer cites every source it uses", () => {
    const answer = mockAnswer(sources);
    expect(answer).toContain("[1]");
    expect(answer).toContain("[2]");
    expect(answer).toContain("$8 per month");
  });

  it("mock answer is honest when there are no sources", () => {
    const answer = mockAnswer([]);
    expect(answer).toMatch(/couldn't find/i);
    expect(answer).not.toMatch(/\[\d+\]/);
  });
});
