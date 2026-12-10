import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase is optional. It is only used when BOTH env vars are set:
 *   NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 * (or NEXT_PUBLIC_SUPABASE_ANON_KEY as a read-only fallback).
 * Otherwise the app runs in demo mode with the in-memory store.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export function supabaseConfigured(): boolean {
  return getSupabaseClient() !== null;
}

/**
 * Expected pgvector schema (see README / supabase/schema.sql):
 *   create table documents (id text primary key, title text, slug text,
 *     category text, content text);
 *   create table chunks (id text primary key, doc_id text references
 *     documents(id), doc_title text, doc_slug text, chunk_index int,
 *     text text, embedding vector(1536));
 *   -- plus the `match_chunks(query_embedding vector, k int)` RPC that
 *   returns rows ordered by cosine similarity.
 */
export interface SupabaseChunkRow {
  id: string;
  doc_id: string;
  doc_title: string;
  doc_slug: string;
  chunk_index: number;
  text: string;
  similarity: number;
}
