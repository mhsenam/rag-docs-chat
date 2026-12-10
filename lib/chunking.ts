import type { Chunk, Doc } from "./types";

export const DEFAULT_CHUNK_SIZE = 600;
export const DEFAULT_CHUNK_OVERLAP = 100;

/**
 * Split a document into overlapping chunks on sentence boundaries.
 * Short docs yield a single chunk; long docs are split near `chunkSize`
 * characters, never mid-sentence when avoidable, with `overlap` characters
 * of context carried into the next chunk.
 */
export function chunkDocument(
  doc: Doc,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_CHUNK_OVERLAP,
): Chunk[] {
  const text = doc.content.replace(/\s+/g, " ").trim();
  if (!text) return [];

  const sentences = text.match(/[^.!?]+[.!?]+["')\]]?\s*/g) ?? [text];
  const chunks: Chunk[] = [];
  let current = "";

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) {
      chunks.push({
        id: `${doc.id}#${chunks.length}`,
        docId: doc.id,
        docTitle: doc.title,
        docSlug: doc.slug,
        index: chunks.length,
        text: trimmed,
      });
    }
    current = "";
  };

  for (const sentence of sentences) {
    if (current.length + sentence.length > chunkSize && current.length > 0) {
      flush();
      // Carry overlap context: the tail of the previous chunk.
      const prev = chunks[chunks.length - 1];
      if (prev && overlap > 0) {
        current = prev.text.slice(-overlap) + " ";
      }
    }
    current += sentence;
  }
  flush();
  return chunks;
}

export function chunkDocuments(docs: Doc[]): Chunk[] {
  return docs.flatMap((doc) => chunkDocument(doc));
}
