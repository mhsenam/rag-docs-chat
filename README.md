# rag-docs-chat

Ask a question about a doc set, get an answer with citations you can actually click to jump to the exact chunk it came from. The docs are for **Lumen Notes**, a note-taking app I made up — 10 docs covering getting started, shortcuts, sync, pricing, sharing, search, tags, version history, attachments, and privacy. Ask *"How much does the Pro plan cost?"* and it'll tell you $8 a month, with a `[1]` you can click to see where it got that from.

![How it works](docs/architecture.svg)

## Demo mode (no keys required)

With zero configuration the app runs in **demo mode**: an in-memory vector store (TF-IDF + cosine similarity) retrieves the most relevant chunks, and a mock answer generator composes the answer from those chunks with `[1]`, `[2]` citations. The UI says so — a banner reads "Demo mode — in-memory TF-IDF store, no keys needed". Set the env vars below to swap in a real LLM and Supabase pgvector, and the UI reports live mode instead.

## How it works

```
Question → POST /api/chat → searchChunks() → answer → SSE stream to the chat UI
```

- **Retrieval** — with Supabase configured and `OPENAI_API_KEY` set, the query gets embedded and matched with the `match_chunks` pgvector RPC. Otherwise (or on any error) it falls back to in-memory TF-IDF cosine over the seeded chunks. It never just fails silently.
- **Answer** — with a key, `gpt-4o-mini` answers via the Vercel AI SDK with a system prompt built from the retrieved chunks only, and citations are required for every claim. Without a key, `mockAnswer()` composes sentences from the chunks.
- **Citations** — every source shows a relevance score, and clicking a citation (or a source card) scrolls to that chunk in the docs panel and highlights it.
- **No match, no invention** — if nothing relevant is found, the answer says so plainly instead of making something up.

Chunks are ~600 characters with 100 characters of overlap (`lib/chunking.ts`), sentence-aware.

## Run it

```bash
npm install
cp .env.example .env.local   # all vars optional — demo mode needs none
npm run dev                  # http://localhost:3000
npm test                     # 17/17 passing — chunking, retrieval ranking, citations
npm run typecheck
```

| Variable | Required? | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | No | Real LLM answers (`gpt-4o-mini`) and embeddings for Supabase retrieval |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Read-only fallback key |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Preferred server-side key |

No real keys are committed anywhere; `.env*` is gitignored and `.env.example` contains only empty placeholders.

## How to add your own docs

1. Add a doc object to `SEEDED_DOCS` in `lib/docs.ts` (`id`, `title`, `slug`, `category`, `content`), or
2. (Supabase mode) insert rows into the `documents` table and chunked rows into `chunks` with embeddings — see `supabase/schema.sql` for the schema and the `match_chunks` RPC. Re-run `npm run build` after editing the seed.
3. Verify retrieval still ranks well: add a case to `lib/retrieval.test.ts` and run `npm test`.
