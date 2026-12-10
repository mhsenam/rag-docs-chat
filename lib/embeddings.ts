/**
 * Embeddings via OpenAI (only used when an OPENAI_API_KEY is set).
 * The demo path never calls this — retrieval there is TF-IDF.
 */
export async function embed(text: string): Promise<number[]> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not set");
  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text,
    }),
  });
  if (!res.ok) {
    throw new Error(`Embedding request failed: ${res.status}`);
  }
  const json = (await res.json()) as {
    data: { embedding: number[] }[];
  };
  return json.data[0].embedding;
}
