import type { Metadata } from "next";

import "./chat.css";
import { books } from "@/content/books";
import { currentUser } from "@/lib/auth";
import { getAvailableChatModels } from "@/lib/ai/chat-models";
import { PageHeaderBand } from "@/components/marketing/page-header-band";
import { TornPaperEdge } from "@/components/brand/torn-paper";
import { ChatPreview } from "@/components/chat/chat-preview";
import {
  SocraticChatWorkspace,
  type ChatBookSummary,
} from "@/components/chat/socratic-chat-workspace";

export const metadata: Metadata = {
  title: "Socratic AI Chat Mentor | LOCK.IN",
  description:
    "Diskusi interaktif full-screen menggunakan Socratic prompting dengan model AI gratis dan konteks penuh buku-buku LOCK.IN.",
};

export const dynamic = "force-dynamic";

interface ChatPageProps {
  searchParams: Promise<{ book?: string }>;
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  let session = null;
  try {
    session = await currentUser();
  } catch {
    // Guest visit
  }

  const { book } = await searchParams;

  const bookSummaries: ChatBookSummary[] = books.map((b) => ({
    slug: b.slug,
    title: b.title,
    levelLabel: b.levelLabel,
    promise: b.promise,
    chapters: b.chapters.map((ch) => ({
      id: ch.id,
      title: ch.title,
      goal: ch.goal,
    })),
  }));

  const availableModels = getAvailableChatModels();

  return (
    <div className="chat-page-root">
      <PageHeaderBand
        title={
          <>
            Socratic <span className="highlight-mint">AI Mentor</span>
          </>
        }
        subtitle="Diskusi interaktif full-screen menggunakan Socratic prompting dengan konteks penuh buku-buku LOCK.IN."
      />
      <TornPaperEdge variant="paper-to-dark" index={0} />
      {session ? (
        <section className="chat-fullscreen-stage" aria-label="Sesi Chat AI Socratic Full Screen">
          <SocraticChatWorkspace
            books={bookSummaries}
            availableModels={availableModels}
            initialBookSlug={book?.toLowerCase()}
          />
        </section>
      ) : (
        <section aria-label="Cuplikan Socratic AI Mentor">
          <ChatPreview />
        </section>
      )}
      <TornPaperEdge variant="dark-to-paper" index={2} />
      <div className="chat-bottom-paper-gap" aria-hidden="true" />
    </div>
  );
}
