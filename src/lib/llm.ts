// Thin fetch wrapper around Vercel AI Gateway's OpenAI-compatible chat
// completions endpoint. Streaming via SSE; one-shot for non-stream calls.

export const CHAT_MODEL = "anthropic/claude-sonnet-5-5";

type Msg = { role: "system" | "user" | "assistant"; content: string };

export function hasLlm(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY);
}

export async function chatStream(messages: Msg[]): Promise<ReadableStream<Uint8Array>> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) throw new Error("AI_GATEWAY_API_KEY not set");

  const upstream = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: CHAT_MODEL, messages, stream: true, temperature: 0.3 }),
  });
  if (!upstream.ok || !upstream.body) {
    throw new Error(`gateway_${upstream.status}`);
  }
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buf = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const data = line.slice(6).trim();
        if (data === "[DONE]") continue;
        try {
          const j = JSON.parse(data) as { choices?: Array<{ delta?: { content?: string } }> };
          const tok = j.choices?.[0]?.delta?.content;
          if (tok) controller.enqueue(encoder.encode(tok));
        } catch {
          // ignore keep-alives / partial frames
        }
      }
    },
  });
}

export async function chatOnce(messages: Msg[]): Promise<string> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) throw new Error("AI_GATEWAY_API_KEY not set");
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: CHAT_MODEL, messages, temperature: 0.4 }),
  });
  if (!r.ok) throw new Error(`gateway_${r.status}`);
  const j = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return j.choices?.[0]?.message?.content ?? "";
}
