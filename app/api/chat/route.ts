import { connection, NextResponse } from "next/server";
import { mockAnswer } from "@/lib/answer";
import { getIndexStats, searchChunks } from "@/lib/store";
import type { Source } from "@/lib/types";

type StreamEvent =
  | { type: "token"; text: string }
  | { type: "done"; sources: Source[]; mode: string; model: string }
  | { type: "error"; message: string };

function sse(event: StreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET() {
  // Opt out of static prerendering: the mode depends on runtime env vars.
  await connection();
  return NextResponse.json(getIndexStats());
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }
  const question =
    typeof (body as { question?: unknown }).question === "string"
      ? ((body as { question: string }).question ?? "").trim()
      : "";
  if (!question) {
    return NextResponse.json(
      { error: "Please ask a question." },
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) =>
        controller.enqueue(encoder.encode(sse(event)));
      try {
        const { sources, mode, fallback } = await searchChunks(question, 4);

        if (sources.length === 0) {
          // No matching docs: still stream the (honest) no-match answer.
          const answer = mockAnswer([]);
          for (const word of answer.split(/(?<=\s)/)) {
            send({ type: "token", text: word });
            await sleep(12);
          }
          send({ type: "done", sources: [], mode, model: "mock" });
          controller.close();
          return;
        }

        if (process.env.OPENAI_API_KEY) {
          // Real LLM path via the Vercel AI SDK, grounded on retrieved chunks.
          const { streamText } = await import("ai");
          const { openai } = await import("@ai-sdk/openai");
          const context = sources
            .map(
              (s, i) =>
                `[${i + 1}] ${s.docTitle}: ${s.text}`,
            )
            .join("\n\n");
          const result = streamText({
            model: openai("gpt-4o-mini"),
            system: `You answer questions using ONLY the documentation excerpts below. Cite every claim with its source number, like [1] or [2]. If the excerpts do not answer the question, say so plainly.\n\n${context}`,
            prompt: question,
          });
          for await (const token of result.textStream) {
            send({ type: "token", text: token });
          }
          send({
            type: "done",
            sources,
            mode: fallback ? "demo" : mode,
            model: "gpt-4o-mini",
          });
        } else {
          // Demo mode: mock answer composed from the retrieved chunks.
          const answer = mockAnswer(sources);
          for (const word of answer.split(/(?<=\s)/)) {
            send({ type: "token", text: word });
            await sleep(12);
          }
          send({ type: "done", sources, mode, model: "mock" });
        }
      } catch (err) {
        send({
          type: "error",
          message:
            err instanceof Error
              ? `Answer generation failed: ${err.message}`
              : "Answer generation failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
