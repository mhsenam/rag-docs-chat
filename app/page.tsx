"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseCitations } from "@/lib/citations";
import type { Source } from "@/lib/types";

interface DocChunk {
  id: string;
  index: number;
  text: string;
}
interface DocEntry {
  id: string;
  title: string;
  slug: string;
  category: string;
  chunks: DocChunk[];
}

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: Source[];
  model?: string;
  streaming?: boolean;
}

type Status = "idle" | "retrieving" | "generating" | "error";

const SUGGESTED = [
  "How much does the Pro plan cost?",
  "How does sync work offline?",
  "What keyboard shortcuts are available?",
  "How do I share a note with my team?",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocEntry[]>([]);
  const [stats, setStats] = useState<{
    mode: string;
    docs: number;
    chunks: number;
  } | null>(null);
  const [highlightedChunk, setHighlightedChunk] = useState<string | null>(
    null,
  );
  const bottomRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  useEffect(() => {
    fetch("/api/docs")
      .then((r) => r.json())
      .then((data) => {
        setDocs(data.docs ?? []);
        setStats({
          mode: data.mode,
          docs: data.docs?.length ?? 0,
          chunks: data.chunks ?? 0,
        });
      })
      .catch(() => setDocs([]));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  const jumpToChunk = useCallback((chunkId: string) => {
    setHighlightedChunk(chunkId);
    const el = document.getElementById(`chunk-${chunkId}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => setHighlightedChunk(null), 2500);
  }, []);

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || status === "retrieving" || status === "generating") return;
      setError(null);
      setInput("");
      const userMsg: Message = { id: ++idRef.current, role: "user", text: q };
      const assistantId = ++idRef.current;
      setMessages((m) => [
        ...m,
        userMsg,
        { id: assistantId, role: "assistant", text: "", streaming: true },
      ]);
      setStatus("retrieving");
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: q }),
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? `Request failed (${res.status}).`);
        }
        setStatus("generating");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let done = false;
        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            let idx: number;
            while ((idx = buffer.indexOf("\n\n")) !== -1) {
              const raw = buffer.slice(0, idx);
              buffer = buffer.slice(idx + 2);
              const line = raw.replace(/^data:\s*/, "").trim();
              if (!line) continue;
              const event = JSON.parse(line) as
                | { type: "token"; text: string }
                | {
                    type: "done";
                    sources: Source[];
                    mode: string;
                    model: string;
                  }
                | { type: "error"; message: string };
              if (event.type === "token") {
                setMessages((m) =>
                  m.map((msg) =>
                    msg.id === assistantId
                      ? { ...msg, text: msg.text + event.text }
                      : msg,
                  ),
                );
              } else if (event.type === "done") {
                setMessages((m) =>
                  m.map((msg) =>
                    msg.id === assistantId
                      ? {
                          ...msg,
                          streaming: false,
                          sources: event.sources,
                          model: event.model,
                        }
                      : msg,
                  ),
                );
                if (event.mode === "supabase") {
                  setStats((s) => (s ? { ...s, mode: "supabase" } : s));
                }
              } else if (event.type === "error") {
                throw new Error(event.message);
              }
            }
          }
        }
        setStatus("idle");
      } catch (err) {
        setStatus("error");
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while generating the answer.",
        );
        setMessages((m) =>
          m.map((msg) =>
            msg.id === assistantId
              ? {
                  ...msg,
                  streaming: false,
                  text:
                    msg.text ||
                    "Sorry — I couldn't generate an answer. Please try again.",
                }
              : msg,
          ),
        );
      }
    },
    [status],
  );

  const busy = status === "retrieving" || status === "generating";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">RAG Docs Chat</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Chat with a documentation set and get answers with clickable sources
          for every claim.
        </p>
        <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
          {stats?.mode === "supabase" ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Supabase pgvector connected
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Demo mode — in-memory TF-IDF store, no keys needed
            </>
          )}
          {stats && (
            <span className="text-zinc-500">
              · {stats.docs} docs · {stats.chunks} chunks
            </span>
          )}
        </p>
      </header>

      <div className="grid flex-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Chat column */}
        <section className="flex min-h-[480px] flex-col rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {messages.length === 0 && (
              <div className="py-8 text-center">
                <p className="text-lg font-medium">Ask the docs anything</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  Every answer is grounded in the Lumen Notes documentation
                  and cites the exact chunk it came from. Try one of these:
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTED.map((s) => (
                    <button
                      key={s}
                      onClick={() => ask(s)}
                      className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) =>
              msg.role === "user" ? (
                <div key={msg.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-zinc-900 px-4 py-2.5 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
                    {msg.text}
                  </p>
                </div>
              ) : (
                <div key={msg.id} className="space-y-3">
                  <div className="max-w-[95%] rounded-2xl rounded-bl-sm bg-zinc-100 px-4 py-3 text-sm leading-7 dark:bg-zinc-800">
                    {msg.text ? (
                      <p>
                        {parseCitations(msg.text).map((seg, i) =>
                          seg.type === "citation" &&
                          seg.sourceIndex !== undefined &&
                          msg.sources?.[seg.sourceIndex] ? (
                            <button
                              key={i}
                              onClick={() =>
                                jumpToChunk(
                                  msg.sources![seg.sourceIndex!].chunkId,
                                )
                              }
                              className="mx-0.5 rounded bg-blue-100 px-1 font-semibold text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200"
                              title={`Source: ${msg.sources[seg.sourceIndex].docTitle}`}
                            >
                              {seg.text}
                            </button>
                          ) : (
                            <span key={i}>{seg.text}</span>
                          ),
                        )}
                      </p>
                    ) : (
                      <p className="text-zinc-500">
                        {status === "retrieving"
                          ? "Searching the docs…"
                          : "Generating an answer…"}
                        <span className="ml-1 inline-block animate-pulse">
                          ▍
                        </span>
                      </p>
                    )}
                    {msg.streaming && msg.text && (
                      <span className="inline-block animate-pulse text-zinc-400">
                        ▍
                      </span>
                    )}
                  </div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Sources ·{" "}
                        {msg.model === "mock" ? "demo mode" : msg.model}
                      </p>
                      {msg.sources.map((s, i) => (
                        <button
                          key={s.chunkId}
                          onClick={() => jumpToChunk(s.chunkId)}
                          className="block w-full rounded-xl border border-zinc-200 p-3 text-left hover:border-blue-400 hover:bg-blue-50/50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          <span className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-medium">
                              [{i + 1}] {s.docTitle}
                            </span>
                            <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              relevance {(s.score * 100).toFixed(0)}%
                            </span>
                          </span>
                          <span className="mt-1 line-clamp-2 block text-xs leading-5 text-zinc-500">
                            {s.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {msg.sources &&
                    msg.sources.length === 0 &&
                    !msg.streaming && (
                      <p className="text-xs text-zinc-500">
                        No matching docs found — try rephrasing, or browse the
                        documentation on the right.
                      </p>
                    )}
                </div>
              ),
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="mx-4 mb-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
            >
              {error}{" "}
              <button
                className="font-semibold underline"
                onClick={() => {
                  const lastUser = [...messages]
                    .reverse()
                    .find((m) => m.role === "user");
                  if (lastUser) ask(lastUser.text);
                }}
              >
                Retry
              </button>
            </div>
          )}

          <form
            className="flex gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Lumen Notes…"
              aria-label="Ask a question about the documentation"
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="shrink-0 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {busy ? "…" : "Ask"}
            </button>
          </form>
        </section>

        {/* Docs / source browser */}
        <aside className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 lg:max-h-[720px] lg:overflow-y-auto">
          <h2 className="text-sm font-semibold">Documentation</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Click a citation in an answer to jump to its source chunk here.
          </p>
          <div className="mt-4 space-y-5">
            {docs.map((doc) => (
              <div key={doc.id}>
                <h3 className="text-sm font-medium">{doc.title}</h3>
                <p className="text-xs text-zinc-400">{doc.category}</p>
                <div className="mt-2 space-y-2">
                  {doc.chunks.map((chunk) => (
                    <p
                      key={chunk.id}
                      id={`chunk-${chunk.id}`}
                      className={`scroll-mt-4 rounded-lg p-2 text-xs leading-5 text-zinc-600 transition-colors dark:text-zinc-400 ${
                        highlightedChunk === chunk.id
                          ? "bg-yellow-200 text-zinc-900 dark:bg-yellow-900/60 dark:text-yellow-100"
                          : "bg-zinc-50 dark:bg-zinc-800/60"
                      }`}
                    >
                      {chunk.text}
                    </p>
                  ))}
                </div>
              </div>
            ))}
            {docs.length === 0 && (
              <p className="text-xs text-zinc-500">Loading docs…</p>
            )}
          </div>
        </aside>
      </div>

      <footer className="text-xs text-zinc-400">
        Demo mode answers are composed from retrieved chunks (TF-IDF + cosine
        similarity) — no LLM key required. Set <code>OPENAI_API_KEY</code> to
        get real LLM answers via the Vercel AI SDK, and Supabase vars to use
        pgvector.
      </footer>
    </div>
  );
}
