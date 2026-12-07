export interface ChatTurnMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamChatResult {
  text: string;
  model: string;
  latencyMs: number;
}

const POLLINATIONS_ENDPOINT = "https://text.pollinations.ai/openai";

/**
 * Streams a Socratic chat completion from Pollinations' keyless free OpenAI-compatible endpoint.
 */
export async function streamPollinationsChat(
  model: string,
  messages: ChatTurnMessage[],
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<StreamChatResult> {
  const start = Date.now();
  const timeoutSignal = AbortSignal.timeout(12000);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  const response = await fetch(POLLINATIONS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: true,
      messages,
    }),
    signal: combinedSignal,
  });

  if (!response.ok) {
    throw new Error(`Pollinations returned status ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body from Pollinations");

  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(":")) continue;
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") break;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content ?? "";
        if (delta) {
          fullText += delta;
          onDelta(delta);
        }
      } catch {
        // Ignore partial or non-JSON keepalive lines
      }
    }
  }

  if (!fullText.trim()) {
    throw new Error("Pollinations returned an empty response");
  }

  return {
    text: fullText,
    model,
    latencyMs: Date.now() - start,
  };
}
