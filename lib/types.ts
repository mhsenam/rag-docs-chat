export interface Doc {
  id: string;
  title: string;
  slug: string;
  category: string;
  content: string;
}

export interface Chunk {
  id: string; // `${docId}#${index}`
  docId: string;
  docTitle: string;
  docSlug: string;
  index: number;
  text: string;
}

export interface ScoredChunk extends Chunk {
  score: number; // 0..1 cosine similarity
}

export interface Source {
  chunkId: string;
  docId: string;
  docTitle: string;
  docSlug: string;
  chunkIndex: number;
  text: string;
  score: number;
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
  mode: "demo" | "supabase" | "llm";
  model: string;
}
