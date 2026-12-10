Chat with a documentation set and get answers with clickable sources for every claim.

# RAG Docs Chat

A small, complete retrieval-augmented generation (RAG) app: ask a question
about a documentation set, get a streamed answer grounded in the docs, and
click any citation to jump to the exact source chunk it came from — with a
relevance score for every source shown.

The seeded doc set is the documentation for **Lumen Notes**, a fictional
note-taking app (10 docs: getting started, shortcuts, sync, pricing, sharing,
search, tags, version history, attachments, privacy).

## Demo note

**No keys required.** With zero configuration the app runs in **demo mode**:
an in-memory vector store (TF-IDF + cosine similarity) retrieves the most
relevant chunks, and a mock answer generator composes the answer from those
chunks with `[1]`, `[2]` citations. The UI says so — a banner reads
"Demo mode — in-memory TF-IDF store, no keys needed". Set the env vars below
to swap in a real LLM and Supabase pgvector; the UI then reports the live
mode instead.

## How it works / architecture

```
User question
  → POST /api/chat
  → searchChunks()            lib/store.ts
      ├─ Supabase configured (+ OPENAI_API_KEY)
      │    → embed query → match_chunks RPC (pgvector) → top-k chunks
      └─ otherwise / on any error
           → in-memory TF-IDF cosine over seeded chunks (demo mode)
  → answer
      ├─ OPENAI_API_KEY set → Vercel AI SDK streamText (gpt-4o-mini),
      │                      system prompt = retrieved chunks only,
      │                      citations required for every claim
      └─ otherwise → mockAnswer() composes sentences from the chunks
  → SSE stream to the chat UI: tokens, then a `done` event with sources
  → UI renders citations as buttons; clicking one scrolls to and
    highlights the source chunk in the docs panel, and every source
    card shows its relevance score.
```

Key files:

| File | What it does |
| --- | --- |
| `lib/docs.ts` | Seeded doc set (10 docs about Lumen Notes) |
| `lib/chunking.ts` | Sentence-aware chunking with overlap |
| `lib/retrieval.ts` | TF-IDF vectors + cosine similarity ranking |
| `lib/citations.ts` | Source formatting, `[n]` rendering/parsing |
| `lib/answer.ts` | Mock answer generator (demo mode) |
| `lib/store.ts` | Store selection: Supabase pgvector or in-memory |
| `lib/supabase.ts` | Supabase client + expected pgvector schema |
| `lib/embeddings.ts` | OpenAI embeddings (only when a key is set) |
| `app/api/chat/route.ts` | SSE chat endpoint (streaming, errors as events) |
| `app/api/docs/route.ts` | Docs + chunks + index stats for the UI |
| `app/page.tsx` | Chat UI, source panel, citations, all states |
| `supabase/schema.sql` | `documents` / `chunks` tables + `match_chunks` RPC |

## Setup

```bash
npm install
cp .env.example .env.local   # all vars optional — demo mode needs none
```

### Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | No | Real LLM answers via the Vercel AI SDK (`gpt-4o-mini`) and embeddings for Supabase retrieval. Without it, answers are mock-composed from retrieved chunks. |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project URL. With the key below, retrieval uses pgvector. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Read-only fallback key. |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Preferred server-side key for Supabase. |

No real keys are committed anywhere; `.env*` is gitignored and
`.env.example` contains only empty placeholders.

## How to run

```bash
npm run dev      # http://localhost:3000 — demo mode, no keys needed
npm run build    # production build
npm start        # serve the production build
npm test         # vitest: chunking, retrieval ranking, citations
npm run typecheck
```

Ask e.g. *"How much does the Pro plan cost?"* — the answer streams in, cites
its sources, and clicking `[1]` (or a source card) scrolls to the pricing
chunk in the docs panel and highlights it.

## How to add your own docs

1. Add a doc object to `SEEDED_DOCS` in `lib/docs.ts` (`id`, `title`, `slug`,
   `category`, `content`), or
2. (Supabase mode) insert rows into the `documents` table and chunked rows
   into `chunks` with embeddings — see `supabase/schema.sql` for the schema
   and `match_chunks` RPC. Re-run `npm run build` after editing the seed.
3. Verify retrieval still ranks well: add a case to
   `lib/retrieval.test.ts` and run `npm test`.

Chunking defaults: ~600 characters per chunk, 100 characters of overlap
(`lib/chunking.ts`).

## States handled

- **Empty chat** — suggested questions.
- **Retrieving** — "Searching the docs…" while the API looks up chunks.
- **Streaming** — tokens appear as they arrive, with a live cursor.
- **No matching docs** — the answer says so plainly instead of inventing one.
- **Answer generation failure** — an error banner with a Retry button.
- **Demo vs. live mode** — the banner and source cards always say which
  store/model produced the answer.

## Tech

Next.js 16 (App Router) · TypeScript · Tailwind CSS · Vercel AI SDK · Supabase
(pgvector) · vitest · GitHub Actions CI (install → typecheck → build → test).
