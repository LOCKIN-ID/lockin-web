import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildMultiBookContext,
  buildSocraticSystemPrompt,
  type BookContextSelection,
} from "@/lib/ai/context";
import { getAvailableChatModels, resolveChatModel } from "@/lib/ai/chat-models";
import { nextHint } from "@/lib/ai/socratic";
import { streamPollinationsChat, type ChatTurnMessage } from "@/lib/ai/providers/pollinations";
import { streamOpenRouterChat } from "@/lib/ai/providers/openrouter";
import { streamGeminiChat } from "@/lib/ai/providers/gemini";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 24 * 1024; // 24 KB for multi-turn conversation + book context refs
const RATE_LIMIT_PER_HOUR = 40;

export async function GET() {
  return Response.json({
    models: getAvailableChatModels(),
  });
}

export async function POST(req: Request) {
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Payload terlalu besar." }, { status: 413 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return Response.json({ error: "Payload terlalu besar." }, { status: 413 });
  }

  let body: {
    model?: string;
    contexts?: BookContextSelection[];
    messages?: Array<{ role: "user" | "assistant"; content: string }>;
  };

  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const history = Array.isArray(body.messages)
    ? body.messages
        .filter(
          (m) =>
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0,
        )
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }))
    : [];

  const lastUserMessage = [...history].reverse().find((m) => m.role === "user");
  if (!lastUserMessage) {
    return Response.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
  }

  const session = await currentUser();
  const userId = session?.user?.id;

  if (userId) {
    try {
      const oneHourAgo = new Date(Date.now() - 3600_000);
      const count = await prisma.chatMessage.count({
        where: { thread: { userId }, createdAt: { gte: oneHourAgo } },
      });
      if (count >= RATE_LIMIT_PER_HOUR) {
        return Response.json(
          { error: "Batas 40 pesan per jam tercapai. Coba lagi nanti atau buka tiket bantuan." },
          { status: 429 },
        );
      }
    } catch {
      // Non-fatal if DB unavailable in edge/preview
    }
  }

  const selectedModel = resolveChatModel(body.model);
  const selections = Array.isArray(body.contexts) ? body.contexts : [];
  const multiContext = buildMultiBookContext(selections);
  const systemPrompt = buildSocraticSystemPrompt(multiContext.promptBlock);

  const turns: ChatTurnMessage[] = [
    { role: "system", content: systemPrompt },
    ...history,
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const pushDelta = (text: string) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: text })}\n\n`));
      };

      let usedProvider = selectedModel.provider;
      let usedModel = selectedModel.model;
      let assistantText = "";

      try {
        if (selectedModel.provider === "pollinations") {
          const res = await streamPollinationsChat(
            selectedModel.model,
            turns,
            (d) => {
              assistantText += d;
              pushDelta(d);
            },
            req.signal,
          );
          usedModel = res.model;
        } else if (selectedModel.provider === "openrouter") {
          const res = await streamOpenRouterChat(
            selectedModel.model,
            turns,
            (d) => {
              assistantText += d;
              pushDelta(d);
            },
            req.signal,
          );
          usedModel = res.model;
        } else if (selectedModel.provider === "gemini") {
          const res = await streamGeminiChat(
            selectedModel.model,
            turns,
            (d) => {
              assistantText += d;
              pushDelta(d);
            },
            req.signal,
          );
          usedModel = res.model;
        } else {
          const hint = nextHint({
            question: lastUserMessage.content,
            context: multiContext.primaryTutorContext,
          });
          assistantText = hint.example
            ? `${hint.text}\n\n\`\`\`\n${hint.example}\n\`\`\``
            : hint.text;
          pushDelta(assistantText);
        }
      } catch {
        if (req.signal.aborted) {
          controller.close();
          return;
        }
        const hint = nextHint({
          question: lastUserMessage.content,
          context: multiContext.primaryTutorContext,
        });
        const prefix =
          multiContext.summaryLabels.length > 0
            ? `[Fallback Socratic Lokal · Konteks: ${multiContext.summaryLabels.join(", ")}]\n\n`
            : `[Fallback Socratic Lokal]\n\n`;
        const fallbackBody = hint.example
          ? `${prefix}${hint.text}\n\n\`\`\`\n${hint.example}\n\`\`\``
          : `${prefix}${hint.text}`;
        assistantText = fallbackBody;
        usedProvider = "offline";
        usedModel = "socratic-ladder";
        pushDelta(fallbackBody);
      }

      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            done: true,
            provider: usedProvider,
            model: usedModel,
            sources: multiContext.citations,
            contexts: multiContext.summaryLabels,
          })}\n\n`,
        ),
      );

      if (userId && assistantText.trim()) {
        try {
          const thread =
            (await prisma.chatThread.findFirst({
              where: { userId, title: "Socratic Chat Workspace" },
            })) ??
            (await prisma.chatThread.create({
              data: { userId, title: "Socratic Chat Workspace" },
            }));
          await prisma.chatMessage.create({
            data: {
              threadId: thread.id,
              role: "user",
              content: lastUserMessage.content,
              provider: usedProvider,
              model: usedModel,
            },
          });
          await prisma.chatMessage.create({
            data: {
              threadId: thread.id,
              role: "assistant",
              content: assistantText,
              provider: usedProvider,
              model: usedModel,
            },
          });
        } catch {
          // non-fatal DB logging
        }
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Tutor-Mode": selectedModel.provider,
    },
  });
}
