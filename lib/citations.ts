import type { ScoredChunk, Source } from "./types";

/** Turn scored chunks into the sources the UI and the answer cite. */
export function toSources(chunks: ScoredChunk[]): Source[] {
  return chunks.map((c) => ({
    chunkId: c.id,
    docId: c.docId,
    docTitle: c.docTitle,
    docSlug: c.docSlug,
    chunkIndex: c.index,
    text: c.text,
    score: Math.round(c.score * 1000) / 1000,
  }));
}

/** `[1]`, `[2]` … in citation order (the order sources are listed). */
export function citationLabel(index: number): string {
  return `[${index + 1}]`;
}

/**
 * Render an answer that cites its sources inline, e.g.
 * "…costs $8 per month [4]." Citations point at `sources` by position.
 */
export function renderCitedAnswer(
  sentences: { text: string; sourceIndex: number }[],
): string {
  return sentences
    .map(({ text, sourceIndex }) => `${text} ${citationLabel(sourceIndex)}`)
    .join(" ");
}

/** Split an answer into segments of plain text and citation references. */
export interface AnswerSegment {
  type: "text" | "citation";
  text: string;
  sourceIndex?: number;
}

export function parseCitations(answer: string): AnswerSegment[] {
  const segments: AnswerSegment[] = [];
  const re = /\[(\d+)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(answer)) !== null) {
    if (m.index > last) {
      segments.push({ type: "text", text: answer.slice(last, m.index) });
    }
    segments.push({
      type: "citation",
      text: m[0],
      sourceIndex: Number(m[1]) - 1,
    });
    last = m.index + m[0].length;
  }
  if (last < answer.length) {
    segments.push({ type: "text", text: answer.slice(last) });
  }
  return segments;
}
