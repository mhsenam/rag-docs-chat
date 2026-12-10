import { describe, expect, it } from "vitest";
import { chunkDocument, chunkDocuments } from "@/lib/chunking";
import type { Doc } from "@/lib/types";
import { SEEDED_DOCS } from "@/lib/docs";

const doc = (content: string, id = "test"): Doc => ({
  id,
  title: "Test doc",
  slug: id,
  category: "Test",
  content,
});

describe("chunking", () => {
  it("returns a single chunk for a short doc", () => {
    const chunks = chunkDocument(doc("Hello world. Short doc."));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toContain("Hello world");
    expect(chunks[0].id).toBe("test#0");
  });

  it("returns no chunks for an empty doc", () => {
    expect(chunkDocument(doc("   "))).toHaveLength(0);
  });

  it("splits long docs into bounded chunks", () => {
    const sentence = "This is a sentence about sync and offline mode. ";
    const chunks = chunkDocument(doc(sentence.repeat(60)), 600, 100);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.text.length).toBeLessThanOrEqual(600 + 120);
    }
    // Chunk ids are sequential and unique.
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
  });

  it("chunks every seeded doc", () => {
    const chunks = chunkDocuments(SEEDED_DOCS);
    expect(SEEDED_DOCS.length).toBe(10);
    expect(chunks.length).toBeGreaterThanOrEqual(10);
    for (const d of SEEDED_DOCS) {
      expect(chunks.some((c) => c.docId === d.id)).toBe(true);
    }
  });
});
