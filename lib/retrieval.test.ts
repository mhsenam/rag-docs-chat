import { describe, expect, it } from "vitest";
import { chunkDocuments } from "@/lib/chunking";
import { retrieve, tokenize } from "@/lib/retrieval";
import { SEEDED_DOCS } from "@/lib/docs";

const chunks = chunkDocuments(SEEDED_DOCS);

describe("retrieval", () => {
  it("tokenizes and drops stopwords", () => {
    const tokens = tokenize("How much does the Pro plan cost?");
    expect(tokens).toContain("pro");
    expect(tokens).toContain("cost");
    expect(tokens).not.toContain("the");
    expect(tokens).not.toContain("how");
  });

  it("ranks the pricing doc first for a pricing question", () => {
    const results = retrieve("How much does the Pro plan cost per month?", chunks);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].docId).toBe("pricing");
    expect(results[0].score).toBeGreaterThan(0);
  });

  it("ranks the shortcuts doc first for a shortcuts question", () => {
    const results = retrieve("keyboard shortcuts create new note", chunks);
    expect(results[0].docId).toBe("keyboard-shortcuts");
  });

  it("ranks the sync doc first for an offline question", () => {
    const results = retrieve("offline sync encryption conflict", chunks);
    expect(results[0].docId).toBe("sync-and-offline");
  });

  it("returns results sorted by score, descending", () => {
    const results = retrieve("notes search tags", chunks);
    for (let i = 1; i < results.length; i++) {
      expect(results[i].score).toBeLessThanOrEqual(results[i - 1].score);
    }
  });

  it("returns no results for an unrelated query", () => {
    const results = retrieve("quantum entanglement zebras photosynthesis", chunks);
    expect(results).toHaveLength(0);
  });

  it("returns no results for an empty query", () => {
    expect(retrieve("   ", chunks)).toHaveLength(0);
  });
});
