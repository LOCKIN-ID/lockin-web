"use client";

import { useCallback, useRef, useState } from "react";

import type { CitationItem } from "@/components/agents/citations";
import type { BookContextSelection } from "@/lib/ai/context";
import type { ChatModelOption } from "@/lib/ai/chat-models";

export interface MentorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  error?: boolean;
  modelLabel?: string;
  contextLabels?: string[];
  sources?: CitationItem[];
  /** Attachment shown on a user turn, e.g. the playground's active file. */
  codeLabel?: string;
}

export interface MentorCodeAttachment {
  /** Human label for the attachment chip, e.g. `weekly_budget_report.py · Python`. */
  label: string;
  /** Fence language for the code block sent to the model. */
  language: string;
  code: string;
}

export interface MentorSendOptions {
  modelId?: string;
  /** Curriculum context sent to `/api/ai/chat` as `contexts`. */
  contexts?: BookContextSelection[];
  /** Active code sent ahead of the prompt, rendered as a fenced block. */
  code?: MentorCodeAttachment | null;
  /** Turn history to rebuild from; used by `retry`, not by callers. */
  baseMessages?: MentorMessage[];
}

export interface UseMentorThreadOptions {
  /** Models offered by `GET /api/ai/chat`; may arrive after first paint. */
  models: ChatModelOption[];
  defaultModelId?: string;
  /** Maps a selection to the chip label shown on the user turn. */
  labelContexts?: (selection: BookContextSelection) => string;
}

/** Keeps a pasted file inside the server's per-message 4000 char slice. */
const MAX_CODE_CHARS = 3000;

function clipCode(code: string): string {
  if (code.length <= MAX_CODE_CHARS) return code;
  return `${code.slice(0, MAX_CODE_CHARS)}\n// … kode dipotong agar hemat konteks`;
}

interface MentorSseFrame {
  delta?: string;
  done?: boolean;
  provider?: string;
  model?: string;
  sources?: CitationItem[];
}

/**
 * Streaming Socratic chat against `/api/ai/chat`. Owns the turn list so both
 * the full-page workspace and the playground panel share one implementation.
 */
export function useMentorThread({
  models,
  defaultModelId,
  labelContexts,
}: UseMentorThreadOptions) {
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedModel, setSelectedModel] = useState(defaultModelId ?? "");

  // Models can land after the first render, so the effective choice is derived.
  const activeModel = selectedModel || defaultModelId || models[0]?.id || "";

  const messagesRef = useRef<MentorMessage[]>([]);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const attachmentsRef = useRef(
    new Map<string, { contexts: BookContextSelection[]; code: MentorCodeAttachment | null }>(),
  );
  const wireRef = useRef(new Map<string, string>());

  const commit = useCallback((next: MentorMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const patchMessage = useCallback(
    (id: string, patch: (message: MentorMessage) => MentorMessage) => {
      commit(messagesRef.current.map((m) => (m.id === id ? patch(m) : m)));
    },
    [commit],
  );

  const setStreamingBusy = useCallback((next: boolean) => {
    busyRef.current = next;
    setBusy(next);
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingBusy(false);
    commit(messagesRef.current.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  }, [commit, setStreamingBusy]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    attachmentsRef.current.clear();
    wireRef.current.clear();
    setStreamingBusy(false);
    commit([]);
  }, [commit, setStreamingBusy]);

  const send = useCallback(
    async (rawPrompt: string, options?: MentorSendOptions) => {
      const prompt = rawPrompt.trim();
      if (!prompt || busyRef.current) return;

      const modelId = options?.modelId ?? activeModel;
      const contexts = options?.contexts ?? [];
      const code = options?.code ?? null;
      const base = options?.baseMessages ?? messagesRef.current;
      const contextLabels = contexts.map(
        (selection) => labelContexts?.(selection) ?? selection.bookSlug,
      );
      const codePrefix =
        code && code.code.trim()
          ? `Konteks kode aktif dari editor (${code.label}):\n\`\`\`${code.language}\n${clipCode(code.code)}\n\`\`\`\n\n`
          : "";

      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const userId = `u-${stamp}`;
      const assistantId = `a-${stamp}`;

      const userMessage: MentorMessage = {
        id: userId,
        role: "user",
        content: prompt,
        contextLabels,
        codeLabel: code?.label,
      };
      const assistantMessage: MentorMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
        modelLabel: models.find((m) => m.id === modelId)?.label ?? modelId,
        contextLabels,
      };

      attachmentsRef.current.set(userId, { contexts, code });
      wireRef.current.set(userId, `${codePrefix}${prompt}`);
      commit([...base, userMessage, assistantMessage]);
      setStreamingBusy(true);

      const history = base
        .filter((m) => !m.error && m.content.trim().length > 0)
        .map((m) => ({
          role: m.role,
          content: m.role === "user" ? (wireRef.current.get(m.id) ?? m.content) : m.content,
        }));
      history.push({ role: "user", content: `${codePrefix}${prompt}` });

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: modelId, contexts, messages: history }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let errText = "Gagal menghubungi tutor AI. Silakan coba lagi.";
          try {
            const errJson: unknown = await res.json();
            if (errJson && typeof errJson === "object" && "error" in errJson) {
              const { error } = errJson;
              if (typeof error === "string" && error) errText = error;
            }
          } catch {
            // keep default error
          }
          patchMessage(assistantId, (m) => ({
            ...m,
            content: errText,
            streaming: false,
            error: true,
          }));
          setStreamingBusy(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const line = frame
              .split("\n")
              .find((candidate) => candidate.startsWith("data:"));
            if (!line) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;
            try {
              const parsed = JSON.parse(payload) as MentorSseFrame;
              if (parsed.delta) {
                accumulated += parsed.delta;
                patchMessage(assistantId, (m) => ({ ...m, content: accumulated }));
              }
              if (parsed.done) {
                patchMessage(assistantId, (m) => ({
                  ...m,
                  streaming: false,
                  modelLabel: parsed.model
                    ? `${parsed.provider ?? "ai"} · ${parsed.model}`
                    : m.modelLabel,
                  sources: parsed.sources ?? [],
                }));
              }
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          patchMessage(assistantId, (m) => ({
            ...m,
            content:
              m.content ||
              "Koneksi terputus saat streaming jawaban. Tekan coba lagi untuk mengulang.",
            streaming: false,
            error: !m.content,
          }));
        }
      } finally {
        abortRef.current = null;
        setStreamingBusy(false);
        commit(messagesRef.current.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
      }
    },
    [activeModel, commit, labelContexts, models, patchMessage, setStreamingBusy],
  );

  const retry = useCallback(
    (assistantIndex: number) => {
      if (busyRef.current) return;
      const prior = messagesRef.current.slice(0, assistantIndex);
      const lastUser = [...prior].reverse().find((m) => m.role === "user");
      if (!lastUser) return;
      const attachment = attachmentsRef.current.get(lastUser.id);
      void send(lastUser.content, {
        modelId: activeModel,
        contexts: attachment?.contexts ?? [],
        code: attachment?.code ?? null,
        baseMessages: prior.slice(0, prior.lastIndexOf(lastUser)),
      });
    },
    [activeModel, send],
  );

  return {
    messages,
    busy,
    selectedModel: activeModel,
    setSelectedModel,
    send,
    stop,
    retry,
    reset,
  };
}
