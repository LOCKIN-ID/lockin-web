"use client";

import {
  BookOpen,
  Bot,
  Layers,
  MessageSquarePlus,
  PanelLeft,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { AISidebar, type SidebarResource } from "@/components/agents/ai-sidebar";
import { ChatApp } from "@/components/agents/chat-app";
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
import {
  PromptInput,
  type PromptAction,
  type PromptCommand,
  type PromptModel,
} from "@/components/agents/prompt-input";
import { StreamingResponse } from "@/components/agents/streaming-response";
import { MentorBody } from "@/components/chat/mentor-body";
import { useMentorThread } from "@/components/chat/mentor-thread";
import {
  AnimatedSidebar,
  AnimatedSidebarContent,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarGroupLabel,
  AnimatedSidebarInset,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarRail,
  AnimatedSidebarTrigger,
} from "@/components/motion/animated-sidebar";
import type { ChatModelOption } from "@/lib/ai/chat-models";
import type { BookContextSelection } from "@/lib/ai/context";

export interface ChatBookSummary {
  slug: string;
  title: string;
  levelLabel: string;
  promise: string;
  chapters: Array<{
    id: string;
    title: string;
    goal: string;
  }>;
}

interface Props {
  books: ChatBookSummary[];
  availableModels: ChatModelOption[];
  initialBookSlug?: string;
}

const STARTER_PROMPTS: Array<{
  id: string;
  label: string;
  prompt: string;
  context: BookContextSelection;
}> = [
  {
    id: "starter-beginner",
    label: "Struktur tag HTML pertama",
    prompt:
      "Saya baru mulai belajar HTML di buku Beginner. Kenapa browser membedakan <h1> dan <p>, dan apa yang terjadi kalau tag penutupnya lupa ditulis?",
    context: { bookSlug: "beginner", chapterId: "b1" },
  },
  {
    id: "starter-intermediate",
    label: "Perbedaan tipe data di JS",
    prompt:
      'Di buku Intermediate Bab 1, kenapa `console.log("12" + 5)` hasilnya `"125"` bukan `17`? Jangan langsung kasih kode perbaikannya, bantu saya pahami polanya.',
    context: { bookSlug: "intermediate", chapterId: "i1" },
  },
  {
    id: "starter-expert",
    label: "Redirection di Linux Shell",
    prompt:
      "Di buku Expert Bab 1, saya sering bingung kapan memakai `>` dan kapan memakai `>>` saat menulis log ke file di BusyBox shell. Bisa bimbing perbedaannya?",
    context: { bookSlug: "expert", chapterId: "e1" },
  },
];

function keyOfContext(sel: BookContextSelection): string {
  return sel.chapterId ? `${sel.bookSlug}:${sel.chapterId}` : sel.bookSlug;
}

function labelForContext(
  sel: BookContextSelection,
  books: ChatBookSummary[],
): string {
  const book = books.find((b) => b.slug === sel.bookSlug);
  if (!book) return sel.bookSlug;
  const shortBook = book.title.replace(/^LOCK\.IN\s*/i, "").split(":")[0];
  if (!sel.chapterId) return `${shortBook} (Semua Bab)`;
  const chIdx = book.chapters.findIndex((c) => c.id === sel.chapterId);
  const ch = chIdx >= 0 ? book.chapters[chIdx] : undefined;
  return ch ? `${shortBook} · Bab ${chIdx + 1}: ${ch.title}` : shortBook;
}

export function SocraticChatWorkspace({
  books,
  availableModels,
  initialBookSlug,
}: Props) {
  const defaultBook =
    books.find((b) => b.slug === initialBookSlug)?.slug ?? books[0]?.slug ?? "beginner";

  const [selectedContexts, setSelectedContexts] = useState<BookContextSelection[]>([
    { bookSlug: defaultBook },
  ]);
  const [input, setInput] = useState("");

  const thread = useMentorThread({
    models: availableModels,
    defaultModelId: availableModels[0]?.id,
    labelContexts: (selection) => labelForContext(selection, books),
  });
  const { messages, busy, selectedModel } = thread;

  const activeTreeId = selectedContexts[0] ? keyOfContext(selectedContexts[0]) : null;

  const sidebarResources: SidebarResource[] = useMemo(
    () =>
      books.map((book) => ({
        id: book.slug,
        label: book.title.replace(/^LOCK\.IN\s*/i, "").split(":")[0],
        kind: "project" as const,
        children: book.chapters.map((ch, idx) => ({
          id: `${book.slug}:${ch.id}`,
          label: `Bab ${idx + 1}: ${ch.title}`,
          kind: "file" as const,
        })),
      })),
    [books],
  );

  const addContext = useCallback((next: BookContextSelection) => {
    setSelectedContexts((prev) => {
      const nextKey = keyOfContext(next);
      if (prev.some((c) => keyOfContext(c) === nextKey)) return prev;
      // If adding a whole book, remove redundant chapter-level entries for that same book
      const filtered = !next.chapterId
        ? prev.filter((c) => c.bookSlug !== next.bookSlug)
        : prev.filter((c) => !(c.bookSlug === next.bookSlug && !c.chapterId));
      return [...filtered, next].slice(0, 6);
    });
  }, []);

  const toggleContext = useCallback((next: BookContextSelection) => {
    setSelectedContexts((prev) => {
      const nextKey = keyOfContext(next);
      if (prev.some((c) => keyOfContext(c) === nextKey)) {
        return prev.filter((c) => keyOfContext(c) !== nextKey);
      }
      const filtered = !next.chapterId
        ? prev.filter((c) => c.bookSlug !== next.bookSlug)
        : prev.filter((c) => !(c.bookSlug === next.bookSlug && !c.chapterId));
      return [...filtered, next].slice(0, 6);
    });
  }, []);

  const removeContext = useCallback((target: BookContextSelection) => {
    const targetKey = keyOfContext(target);
    setSelectedContexts((prev) => prev.filter((c) => keyOfContext(c) !== targetKey));
  }, []);

  const handleSidebarSelect = useCallback(
    (resourceId: string) => {
      if (resourceId.includes(":")) {
        const [bookSlug, chapterId] = resourceId.split(":");
        toggleContext({ bookSlug, chapterId });
      } else {
        toggleContext({ bookSlug: resourceId });
      }
    },
    [toggleContext],
  );

  const promptModels: PromptModel[] = useMemo(
    () =>
      availableModels.map((m) => ({
        value: m.id,
        label: m.label,
        icon: <Sparkles className="size-3.5" />,
      })),
    [availableModels],
  );

  const promptActions: PromptAction[] = useMemo(
    () => [
      ...books.map((book) => ({
        value: `add:${book.slug}`,
        label: `Tambah Konteks: ${book.title.replace(/^LOCK\.IN\s*/i, "").split(":")[0]}`,
        description: `${book.levelLabel} · ${book.chapters.length} bab`,
        icon: <BookOpen className="size-4" />,
      })),
      {
        value: "add:all",
        label: "Lampirkan Semua Buku (3 Seri)",
        description: "Gabungkan konteks Beginner, Intermediate, dan Expert",
        icon: <Layers className="size-4" />,
      },
      {
        value: "clear:contexts",
        label: "Kosongkan Konteks Buku",
        description: "Mulai tanpa lampiran modul tertentu",
        icon: <Trash2 className="size-4" />,
      },
    ],
    [books],
  );

  const promptCommands: PromptCommand[] = useMemo(
    () => [
      {
        value: "beginner",
        label: "Konteks Beginner",
        description: "Lampirkan modul HTML & CSS",
        icon: <BookOpen className="size-4" />,
      },
      {
        value: "intermediate",
        label: "Konteks Intermediate",
        description: "Lampirkan modul JavaScript & Async",
        icon: <BookOpen className="size-4" />,
      },
      {
        value: "expert",
        label: "Konteks Expert",
        description: "Lampirkan modul Python & Linux Shell",
        icon: <BookOpen className="size-4" />,
      },
      {
        value: "semua-buku",
        label: "Semua Buku",
        description: "Lampirkan seluruh seri LOCK.IN",
        icon: <Layers className="size-4" />,
      },
      {
        value: "reset-konteks",
        label: "Reset Konteks",
        description: "Hapus semua konteks buku aktif",
        icon: <RotateCcw className="size-4" />,
      },
    ],
    [],
  );

  const handleAction = useCallback(
    (action: string) => {
      if (action === "add:all") {
        setSelectedContexts(books.map((b) => ({ bookSlug: b.slug })));
        return;
      }
      if (action === "clear:contexts") {
        setSelectedContexts([]);
        return;
      }
      if (action.startsWith("add:")) {
        const slug = action.slice(4);
        addContext({ bookSlug: slug });
      }
    },
    [addContext, books],
  );

  const handleCommand = useCallback(
    (command: string) => {
      if (command === "beginner" || command === "intermediate" || command === "expert") {
        addContext({ bookSlug: command });
      } else if (command === "semua-buku") {
        setSelectedContexts(books.map((b) => ({ bookSlug: b.slug })));
      } else if (command === "reset-konteks") {
        setSelectedContexts([]);
      }
    },
    [addContext, books],
  );

  const handleSubmit = useCallback(
    (value: string, model?: string) => {
      setInput("");
      void thread.send(value, { contexts: selectedContexts, modelId: model });
    },
    [selectedContexts, thread],
  );

  return (
    <div className="chat-workspace-shell">
      <ChatApp sidebarWidth="17.5rem" className="chat-app-frame">
        <AnimatedSidebar className="chat-sidebar-forest" panelClassName="chat-sidebar-panel">
          <AnimatedSidebarContent className="p-2" data-lenis-prevent>
            <AnimatedSidebarGroup>
              <AnimatedSidebarMenu>
                <AnimatedSidebarMenuItem>
                  <AnimatedSidebarMenuButton
                    icon={<MessageSquarePlus className="size-4" />}
                    onSelect={thread.reset}
                    className="chat-new-btn"
                  >
                    <span>Sesi Baru</span>
                  </AnimatedSidebarMenuButton>
                </AnimatedSidebarMenuItem>
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroup>

            <AnimatedSidebarGroup>
              <AnimatedSidebarGroupLabel>
                Environment Konteks Buku
              </AnimatedSidebarGroupLabel>
              <AnimatedSidebarGroupContent>
                <p className="px-2 pb-2 text-xs text-muted-foreground">
                  Klik buku atau bab untuk menambah / melepas konteks prompt.
                </p>
                <AISidebar
                  items={sidebarResources}
                  activeId={activeTreeId}
                  defaultExpandedIds={[defaultBook]}
                  onActiveChange={handleSidebarSelect}
                  ariaLabel="Pilih konteks buku dan bab LOCK.IN"
                />
              </AnimatedSidebarGroupContent>
            </AnimatedSidebarGroup>

            <AnimatedSidebarGroup>
              <AnimatedSidebarGroupLabel>
                Ringkasan Aktif ({selectedContexts.length})
              </AnimatedSidebarGroupLabel>
              <AnimatedSidebarGroupContent className="px-2 pb-2">
                {selectedContexts.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Belum ada buku dipilih.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {selectedContexts.map((sel) => (
                      <li
                        key={keyOfContext(sel)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                      >
                        <span className="truncate font-medium">
                          {labelForContext(sel, books)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeContext(sel)}
                          aria-label={`Hapus konteks ${labelForContext(sel, books)}`}
                          className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </AnimatedSidebarGroupContent>
            </AnimatedSidebarGroup>
          </AnimatedSidebarContent>
          <AnimatedSidebarRail />
        </AnimatedSidebar>

        <AnimatedSidebarInset className="chat-main-canvas flex h-full min-h-0 flex-col">
          {/* Top Bar */}
          <header className="chat-studio-bar flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <AnimatedSidebarTrigger
                className="chat-studio-bar__trigger"
                aria-label="Buka atau tutup sidebar konteks buku"
                title="Buka atau tutup sidebar buku"
              >
                <PanelLeft className="size-4" />
              </AnimatedSidebarTrigger>
              <div className="min-w-0">
                <h1 className="chat-studio-bar__title font-display text-sm font-extrabold">
                  LOCK.IN Socratic AI Mentor
                </h1>
                <p className="chat-studio-bar__sub truncate text-xs">
                  {selectedContexts.length > 0
                    ? `Environment: ${selectedContexts.map((c) => labelForContext(c, books)).join(" · ")}`
                    : "Environment: Umum (pilih buku untuk konteks kurikulum)"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href="/playground" className="chat-studio-bar__pill">
                <span>Buka Playground</span>
              </Link>
              <button
                type="button"
                onClick={thread.reset}
                className="chat-studio-bar__pill"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset Chat</span>
              </button>
            </div>
          </header>

          {/* Message Stream */}
          <MessageScroller
            followOutput={messages.length > 0}
            smooth
            busy={busy}
            navigation={messages.length > 1 ? "rail" : undefined}
            className="min-h-0 flex-1"
            contentClassName="mx-auto w-full max-w-3xl px-4 py-5"
            data-lenis-prevent
          >
            {messages.length === 0 ? (
              <div className="chat-empty-state">
                <div className="chat-empty-state__icon" aria-hidden="true">
                  <Bot className="size-6" />
                </div>
                <h3 className="font-display text-xl font-extrabold text-foreground">
                  Belajar dengan Pertanyaan Socratic
                </h3>
                <p className="max-w-[54ch] text-sm text-muted-foreground">
                  Tutor AI ini tidak langsung menyuapi jawaban jadi. Lampirkan satu atau lebih buku LOCK.IN sebagai environment belajar agar petunjuk tepat sasaran ke bab dan sandbox terkait.
                </p>

                <div className="chat-starters-grid">
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter.id}
                      type="button"
                      className="chat-starter-card"
                      onClick={() => {
                        const nextContexts = [starter.context];
                        setSelectedContexts(nextContexts);
                        void thread.send(starter.prompt, { contexts: nextContexts });
                      }}
                    >
                      <span className="chat-starter-card__tag">
                        {labelForContext(starter.context, books)}
                      </span>
                      <strong className="chat-starter-card__title">
                        {starter.label}
                      </strong>
                      <span className="chat-starter-card__preview">
                        {starter.prompt}
                      </span>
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
                        {msg.contextLabels && msg.contextLabels.length > 0 ? (
                          <MessageHeader>
                            <span className="text-[11px] font-medium text-muted-foreground">
                              Konteks: {msg.contextLabels.join(" + ")}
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
                            Tutor Socratic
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
                            onRetry={() => thread.retry(idx)}
                            sources={msg.sources}
                          >
                            <MentorBody
                              content={msg.content}
                              streaming={msg.streaming}
                            />
                          </StreamingResponse>
                        )}

                        {msg.contextLabels && msg.contextLabels.length > 0 ? (
                          <MessageFooter>
                            <span className="text-[11px] text-muted-foreground">
                              Environment aktif: {msg.contextLabels.join(" · ")}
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

          {/* Attached Book Context Environment Bar + PromptInput */}
          <div className="chat-composer-dock shrink-0 px-4 pb-4 pt-3">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5">
              {/* Quick Environment Context Chips */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="region"
                aria-label="Konteks buku aktif untuk prompt"
              >
                <span className="text-xs font-bold text-[#245038]">
                  Konteks Buku:
                </span>
                {books.map((book) => {
                  const hasWhole = selectedContexts.some(
                    (c) => c.bookSlug === book.slug && !c.chapterId,
                  );
                  const hasChapter = selectedContexts.some(
                    (c) => c.bookSlug === book.slug && Boolean(c.chapterId),
                  );
                  const active = hasWhole || hasChapter;
                  const shortName = book.title
                    .replace(/^LOCK\.IN\s*/i, "")
                    .split(":")[0];

                  return (
                    <button
                      key={book.slug}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleContext({ bookSlug: book.slug })}
                      className={`chat-ctx-pill ${active ? "chat-ctx-pill--active" : ""}`}
                    >
                      <span>{shortName}</span>
                    </button>
                  );
                })}

                {selectedContexts
                  .filter((c) => Boolean(c.chapterId))
                  .map((chSel) => (
                    <span
                      key={keyOfContext(chSel)}
                      className="chat-ctx-chapter-chip"
                    >
                      <span>{labelForContext(chSel, books)}</span>
                      <button
                        type="button"
                        onClick={() => removeContext(chSel)}
                        aria-label={`Lepas ${labelForContext(chSel, books)}`}
                        className="rounded-full p-0.5 hover:bg-foreground/10"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
              </div>

              <PromptInput
                value={input}
                onValueChange={setInput}
                loading={busy}
                onStop={thread.stop}
                onSubmit={handleSubmit}
                minRows={1}
                maxRows={5}
                placeholder="Tanya konsep, error kode, atau ketik / untuk memilih konteks buku..."
                models={promptModels}
                model={selectedModel}
                onModelChange={thread.setSelectedModel}
                actions={promptActions}
                onAction={handleAction}
                commands={promptCommands}
                onCommand={handleCommand}
              />
            </div>
          </div>
        </AnimatedSidebarInset>
      </ChatApp>
    </div>
  );
}
