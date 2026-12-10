import { SEEDED_DOCS } from "./docs";
import { chunkDocuments } from "./chunking";
import { retrieve } from "./retrieval";
import { toSources } from "./citations";
import { getSupabaseClient, type SupabaseChunkRow } from "./supabase";
import type { Chunk, ScoredChunk, Source } from "./types";

export type StoreMode = "demo" | "supabase";

/** In-memory vector store: TF-IDF vectors over the seeded (or custom) docs. */
class InMemoryStore {
  private chunks: Chunk[];

  constructor() {
    this.chunks = chunkDocuments(SEEDED_DOCS);
  }

  search(query: string, k = 4): ScoredChunk[] {
    return retrieve(query, this.chunks, k);
  }

  allChunks(): Chunk[] {
    return this.chunks;
  }

  docCount(): number {
    return SEEDED_DOCS.length;
  }
}

const memoryStore = new InMemoryStore();

export function getStoreMode(): StoreMode {
  return getSupabaseClient() ? "supabase" : "demo";
}

export function getIndexStats() {
  return {
    mode: getStoreMode(),
    docs: SEEDED_DOCS.length,
    chunks: memoryStore.allChunks().length,
  };
}

export function listDocs() {
  return SEEDED_DOCS.map((d) => ({
    id: d.id,
    title: d.title,
    slug: d.slug,
    category: d.category,
    chunks: memoryStore
      .allChunks()
      .filter((c) => c.docId === d.id)
      .map((c) => ({ id: c.id, index: c.index, text: c.text })),
  }));
}

function supabaseRowsToSources(rows: SupabaseChunkRow[]): Source[] {
  return rows.map((r) => ({
    chunkId: r.id,
    docId: r.doc_id,
    docTitle: r.doc_title,
    docSlug: r.doc_slug,
    chunkIndex: r.chunk_index,
    text: r.text,
    score: Math.round(r.similarity * 1000) / 1000,
  }));
}

/**
 * Search for the chunks most relevant to `query`.
 *
 * - Supabase configured: tries the `match_chunks` pgvector RPC. A real
 *   embedding model is needed to build the query vector; without an
 *   OPENAI_API_KEY the RPC call cannot be embedded, so it falls back.
 * - Otherwise (or on any Supabase error): TF-IDF cosine over the
 *   in-memory store, so the demo always works.
 */
export async function searchChunks(
  query: string,
  k = 4,
): Promise<{ sources: Source[]; mode: StoreMode; fallback: boolean }> {
  const client = getSupabaseClient();
  if (client && process.env.OPENAI_API_KEY) {
    try {
      const { embed } = await import("./embeddings");
      const queryEmbedding = await embed(query);
      const { data, error } = await client.rpc("match_chunks", {
        query_embedding: queryEmbedding,
        match_count: k,
      });
      if (!error && data && data.length > 0) {
        return {
          sources: supabaseRowsToSources(data as SupabaseChunkRow[]),
          mode: "supabase",
          fallback: false,
        };
      }
    } catch {
      // Fall through to the in-memory store — the demo must never break.
    }
  }

  const scored = memoryStore.search(query, k);
  return {
    sources: toSources(scored),
    mode: getStoreMode(),
    fallback: client !== null,
  };
}
