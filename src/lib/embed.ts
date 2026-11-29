// Thin fetch wrapper around Vercel AI Gateway's OpenAI-compatible embeddings
// endpoint. Avoids pinning to a specific AI SDK minor; easy to swap later.
// The model string goes through the gateway's provider routing.

const EMBED_MODEL = "openai/text-embedding-3-small"; // 1536-dim

export async function embedBatch(texts: string[]): Promise<number[][] | null> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key || texts.length === 0) return null;

  const r = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ model: EMBED_MODEL, input: texts }),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { data?: Array<{ embedding: number[] }> };
  return j.data?.map((d) => d.embedding) ?? null;
}

export async function embedOne(text: string): Promise<number[] | null> {
  const [e] = (await embedBatch([text])) ?? [];
  return e ?? null;
}
