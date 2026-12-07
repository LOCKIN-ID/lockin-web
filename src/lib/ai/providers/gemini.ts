import type { TutorContext } from "../socratic";
import type { StreamTutorResult } from "./openrouter";
import type { ChatTurnMessage } from "./pollinations";

export async function streamGeminiChat(
  modelOverride: string | undefined,
  messages: ChatTurnMessage[],
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<StreamTutorResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const model = modelOverride || process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const start = Date.now();

  const systemParts = messages
    .filter((m) => m.role === "system")
    .map((m) => ({ text: m.content }));
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: systemParts },
      contents,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body from Gemini");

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
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      try {
        const parsed = JSON.parse(payload);
        const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        if (delta) {
          fullText += delta;
          onDelta(delta);
        }
      } catch {
        // ignore partial chunks
      }
    }
  }

  return {
    text: fullText,
    model,
    latencyMs: Date.now() - start,
  };
}

export async function streamGemini(
  question: string,
  context: TutorContext,
  onDelta: (delta: string) => void,
): Promise<StreamTutorResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const start = Date.now();

  const systemInstruction = `You are LOCK.IN's Socratic programming tutor.
Never provide complete solutions directly. Guide the student with questions, concept names, and small hints.
Context:
Book: ${context.bookTitle ?? "N/A"}
Chapter: ${context.chapterTitle ?? "N/A"}
Section: ${context.sectionTitle ?? "N/A"}
Keywords: ${context.keywords?.join(", ") ?? "N/A"}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: question }],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body from Gemini");

  const decoder = new TextDecoder();
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split("\n");

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const payload = line.slice(6).trim();
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          if (delta) {
            fullText += delta;
            onDelta(delta);
          }
        } catch {
          // ignore
        }
      }
    }
  }

  return {
    text: fullText,
    model,
    latencyMs: Date.now() - start,
  };
}
