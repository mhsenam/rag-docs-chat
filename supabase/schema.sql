-- Supabase schema for rag-docs-chat (optional; demo mode needs none of this).
-- Run in the Supabase SQL editor, then set NEXT_PUBLIC_SUPABASE_URL and
-- SUPABASE_SERVICE_ROLE_KEY (plus OPENAI_API_KEY for embeddings) in .env.local.

create extension if not exists vector;

create table if not exists documents (
  id text primary key,
  title text not null,
  slug text not null,
  category text not null,
  content text not null
);

create table if not exists chunks (
  id text primary key,
  doc_id text not null references documents (id) on delete cascade,
  doc_title text not null,
  doc_slug text not null,
  chunk_index int not null,
  text text not null,
  embedding vector(1536)
);

create index if not exists chunks_embedding_idx
  on chunks using ivfflat (embedding vector_cosine_ops);

-- Similarity search used by lib/store.ts.
create or replace function match_chunks(
  query_embedding vector(1536),
  match_count int default 4
)
returns table (
  id text,
  doc_id text,
  doc_title text,
  doc_slug text,
  chunk_index int,
  text text,
  similarity float
)
language sql stable
as $$
  select
    c.id, c.doc_id, c.doc_title, c.doc_slug, c.chunk_index, c.text,
    1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
