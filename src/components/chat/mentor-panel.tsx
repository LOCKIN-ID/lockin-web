"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bot, FileCode2, PanelRightClose, Sparkles, User } from "lucide-react";

import { ThinkingShimmer } from "@/components/agents/loading-states";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@/components/agents/message";
import {
  MessageBubble,
  MessageBubbleContent,
} from "@/components/agents/message-bubble";
import { MessageScroller } from "@/components/agents/message-scroller";
import { PromptInput, type PromptModel } from "@/components/agents/prompt-input";
import { StreamingResponse } from "@/components/agents/streaming-response";
import { MentorBody } from "@/components/chat/mentor-body";
import { useMentorThread, type MentorCodeAttachment } from "@/components/chat/mentor-thread";
import type { ChatModelOption } from "@/lib/ai/chat-models";

export interface MentorPanelLesson {
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  goal: string;
}

export interface MentorPanelProps {
  lesson: MentorPanelLesson;
  /** Active editor buffer, sent with every prompt while the chip is on. */
  code: MentorCodeAttachment;
  /** Where the full-screen chat workspace lives, for `chatHref`. */
  chatHref: string;
  onClose: () => void;
}

const STARTER_PROMPTS: Array<{ id: string; label: string; prompt: string }> = [
  {
    id: "mentor-walkthrough",
    label: "Bedah alur kode",
    prompt:
      "Tolong bantu saya memahami alur kode yang sedang terbuka. Bagian mana yang sebaiknya saya baca lebih dulu, dan kenapa?",
  },
  {
    id: "mentor-debug",
    label: "Kode tidak jalan",
    prompt:
      "Hasil eksekusi kode ini tidak sesuai harapan saya. Bantu saya menemukan penyebabnya lewat pertanyaan pemandu, jangan langsung beri kode jadi.",
  },
  {
    id: "mentor-challenge",
    label: "Tantang saya",
    prompt:
      "Beri saya satu tantangan kecil untuk memodifikasi kode ini agar saya makin paham konsepnya.",
  },
];

function isChatModelOption(value: unknown): value is ChatModelOption {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === "string" && typeof candidate.label === "string";
}

export function MentorPanel({ lesson, code, chatHref, onClose }: MentorPanelProps) {
  const [models, setModels] = useState<ChatModelOption[]>([]);
  const [attachCode, setAttachCode] = useState(true);

  const thread = useMentorThread({
    models,
    labelContexts: (selection) =>
      selection.bookSlug === lesson.bookSlug ? lesson.bookTitle : selection.bookSlug,
  });
  const { messages, busy, selectedModel, setSelectedModel, send, stop, retry } = thread;

  // The model list is runtime configuration, so it is read from the route that
  // already exposes it instead of being baked into this page's props.
  useEffect(() => {
    let alive = true;
    fetch("/api/ai/chat")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: unknown) => {
        if (!alive || !payload || typeof payload !== "object") return;
        if (!("models" in payload)) return;
        const { models: list } = payload;
        if (Array.isArray(list)) setModels(list.filter(isChatModelOption));
      })
      .catch(() => {
        // Composer still works: the route resolves a default model.
      });
    return () => {
      alive = false;
    };
  }, []);

  const promptModels: PromptModel[] = useMemo(
    () =>
      models.map((m) => ({
        value: m.id,
        label: m.label,
        icon: <Sparkles className="size-3.5" />,
      })),
    [models],
  );

  const contexts = useMemo(
    () => (lesson.bookSlug === "starter" ? [] : [{ bookSlug: lesson.bookSlug }]),
    [lesson.bookSlug],
  );

  const submitPrompt = useCallback(
    (value: string, modelId?: string) => {
      void send(value, {
        contexts,
        code: attachCode ? code : null,
        modelId: modelId ?? selectedModel,
      });
    },
    [attachCode, code, contexts, selectedModel, send],
  );

  return (
    <aside className="fw-mentor" aria-label="Mentor AI Socratic">
      <header className="fw-mentor__head">
        <div className="fw-mentor__identity">
          <span className="fw-mentor__mark" aria-hidden="true">
            <Sparkles className="size-4" />
          </span>
          <div className="fw-mentor__titles">
            <strong>Mentor Socratic</strong>
            <span className="fw-mentor__sub">
              {lesson.bookSlug === "starter"
                ? `${lesson.chapterTitle} · tanpa konteks buku`
                : `${lesson.bookTitle} · ${lesson.chapterTitle}`}
            </span>
          </div>
        </div>
        <div className="fw-mentor__actions">
          <Link href={chatHref} className="fw-mentor__link">
            Halaman penuh
          </Link>
          <button
            type="button"
            className="fw-mentor__close"
            onClick={onClose}
            aria-label="Tutup panel mentor"
            title="Tutup mentor (Esc)"
          >
            <PanelRightClose className="size-4" />
          </button>
        </div>
      </header>

      <div className="fw-mentor__bar">
        <p className="fw-mentor__goal">
          <strong>Tujuan lab:</strong> {lesson.goal}
        </p>
        <button
          type="button"
          className={`fw-mentor-chip ${attachCode ? "is-on" : ""}`}
          aria-pressed={attachCode}
          onClick={() => setAttachCode((prev) => !prev)}
          title={
            attachCode
              ? "Kode editor dilampirkan ke setiap pertanyaan"
              : "Kode editor tidak dikirim"
          }
        >
          <FileCode2 className="size-3.5" />
          <span className="fw-mentor-chip__label">{code.label}</span>
          <span className="fw-mentor-chip__state">{attachCode ? "Terlampir" : "Dilepas"}</span>
        </button>
      </div>

      <MessageScroller
        followOutput={messages.length > 0}
        smooth
        busy={busy}
        className="fw-mentor__stream"
        contentClassName="fw-mentor__content"
        data-lenis-prevent
      >
        {messages.length === 0 ? (
          <div className="fw-mentor__empty">
            <div className="fw-mentor__empty-icon" aria-hidden="true">
              <Bot className="size-5" />
            </div>
            <h3>Belajar dari kode yang sedang kamu tulis</h3>
            <p>
              Mentor ini membaca isi editor dan kurikulum aktif, lalu membimbing
              dengan pertanyaan pemantik — bukan jawaban instan.
            </p>
            <div className="fw-mentor__starters">
              {STARTER_PROMPTS.map((starter) => (
                <button
                  key={starter.id}
                  type="button"
                  className="fw-mentor-starter"
                  onClick={() => submitPrompt(starter.prompt)}
                >
                  <strong>{starter.label}</strong>
                  <span>{starter.prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <MessageGroup spacing="default">
            {messages.map((msg, idx) =>
              msg.role === "user" ? (
                <Message key={msg.id} from="user" animateIn>
                  <MessageAvatar className="bg-primary text-primary-foreground">
                    <User className="size-4" />
                  </MessageAvatar>
                  <MessageContent>
                    {msg.codeLabel ? (
                      <MessageHeader>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {msg.codeLabel}
                        </span>
                      </MessageHeader>
                    ) : null}
                    <MessageBubble variant="solid" align="end">
                      <MessageBubbleContent>{msg.content}</MessageBubbleContent>
                    </MessageBubble>
                  </MessageContent>
                </Message>
              ) : (
                <Message key={msg.id} from="assistant" animateIn>
                  <MessageAvatar className="border border-border bg-secondary text-foreground">
                    <Bot className="size-4" />
                  </MessageAvatar>
                  <MessageContent>
                    <MessageHeader>
                      <span className="text-xs font-semibold text-foreground">
                        Mentor Socratic
                      </span>
                      {msg.modelLabel ? (
                        <span className="text-[11px] text-muted-foreground">
                          · {msg.modelLabel}
                        </span>
                      ) : null}
                    </MessageHeader>

                    {msg.error ? (
                      <MessageBubble variant="danger" align="start">
                        <MessageBubbleContent>{msg.content}</MessageBubbleContent>
                      </MessageBubble>
                    ) : msg.streaming && !msg.content ? (
                      <div className="py-1">
                        <ThinkingShimmer>
                          Menyiapkan pertanyaan pemantik Socratic...
                        </ThinkingShimmer>
                      </div>
                    ) : (
                      <StreamingResponse
                        status={msg.streaming ? "streaming" : "complete"}
                        copyText={msg.content}
                        onRetry={() => retry(idx)}
                        sources={msg.sources}
                      >
                        <MentorBody content={msg.content} streaming={msg.streaming} />
                      </StreamingResponse>
                    )}

                    {msg.contextLabels && msg.contextLabels.length > 0 ? (
                      <MessageFooter>
                        <span className="text-[11px] text-muted-foreground">
                          Environment: {msg.contextLabels.join(" · ")}
                        </span>
                      </MessageFooter>
                    ) : null}
                  </MessageContent>
                </Message>
              ),
            )}
          </MessageGroup>
        )}
      </MessageScroller>

      <div className="fw-mentor__dock">
        <PromptInput
          loading={busy}
          onStop={stop}
          onSubmit={(value, model) => {
            if (model && model !== selectedModel) setSelectedModel(model);
            submitPrompt(value, model);
          }}
          minRows={1}
          maxRows={4}
          placeholder="Tanya konsep, minta petunjuk, atau tempel error dari console..."
          models={promptModels}
          model={selectedModel}
          onModelChange={setSelectedModel}
        />
      </div>
    </aside>
  );
}
