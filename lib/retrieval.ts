import type { Chunk, ScoredChunk } from "./types";

const STOPWORDS = new Set(
  "a an the and or but of to in on for with is are was were be been it its this that these those i you he she we they my your his her our their me him us them what when where which who how do does did can could should would will just not no yes if then than so as at by from about into over under very more most other some any all each".split(
    " ",
  ),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

/** Inverse document frequency across a corpus of token lists. */
export function computeIdf(corpus: string[][]): Map<string, number> {
  const df = new Map<string, number>();
  for (const tokens of corpus) {
    for (const t of new Set(tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const idf = new Map<string, number>();
  const n = Math.max(corpus.length, 1);
  for (const [term, count] of df) {
    idf.set(term, Math.log(1 + n / count));
  }
  return idf;
}

export function tfidfVector(
  tokens: string[],
  idf: Map<string, number>,
): Map<string, number> {
  const tf = termFrequency(tokens);
  const vec = new Map<string, number>();
  for (const [term, count] of tf) {
    vec.set(term, count * (idf.get(term) ?? Math.log(2)));
  }
  return vec;
}

export function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>,
): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const v of a.values()) normA += v * v;
  for (const v of b.values()) normB += v * v;
  if (normA === 0 || normB === 0) return 0;
  for (const [term, v] of a) {
    const bv = b.get(term);
    if (bv !== undefined) dot += v * bv;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Rank chunks by TF-IDF cosine similarity to the query.
 * Returns the top `k` chunks with a score above `minScore` (default 0.05),
 * sorted best-first. An empty query returns no results.
 */
export function retrieve(
  query: string,
  chunks: Chunk[],
  k = 4,
  minScore = 0.05,
): ScoredChunk[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || chunks.length === 0) return [];

  const corpus = chunks.map((c) => tokenize(c.text));
  const idf = computeIdf(corpus);
  const queryVec = tfidfVector(queryTokens, idf);

  return chunks
    .map((chunk, i) => ({
      ...chunk,
      score: cosineSimilarity(queryVec, tfidfVector(corpus[i], idf)),
    }))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
