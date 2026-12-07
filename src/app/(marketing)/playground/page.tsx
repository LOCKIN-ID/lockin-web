import type { Metadata } from "next";

import "./playground.css";
import { books } from "@/content/books";
import { currentUser } from "@/lib/auth";
import { PageHeaderBand } from "@/components/marketing/page-header-band";
import { TornPaperEdge } from "@/components/brand/torn-paper";
import { FernwayPlayground } from "@/components/playground/fernway-playground";
import { PlaygroundPreview } from "@/components/playground/playground-preview";
import { ChatPreview } from "@/components/chat/chat-preview";
import { extractBookLessons, STARTER_LESSONS } from "@/lib/playground/lessons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Code Learning Playground | LOCK.IN",
  description:
    "Studio belajar kode interaktif dengan Python, JavaScript, HTML, dan Terminal Linux Shell di browser.",
};

export default async function PlaygroundPage() {
  let session = null;
  try {
    session = await currentUser();
  } catch {
    // Guest visit
  }

  const bookLessons = extractBookLessons(books, { maxPerBook: 3 });
  const lessons = [...STARTER_LESSONS, ...bookLessons];

  return (
    <div className="pg-page-root">
      {/* Top Paper Header */}
      <PageHeaderBand
        title={
          <>
            Code <span className="highlight-mint">Playground</span>
          </>
        }
        subtitle="Ruang praktik ringan untuk mempelajari Python, JavaScript, HTML, dan Linux Terminal langsung di browser tanpa setup IDE yang berat."
      />

      <TornPaperEdge variant="paper-to-dark" index={1} />

      {/* Full-bleed Forest Deep Band framing the warm-grey Fernway Studio */}
      <section className="pg-studio-band" aria-label="Studio Code Playground">
        <div className="container">
          {session ? <FernwayPlayground lessons={lessons} /> : <PlaygroundPreview />}
        </div>
      </section>

      <TornPaperEdge variant="dark-to-paper" index={3} />

      {/* The AI entry in the public nav lands here: a guest still meets the mentor. */}
      {session ? null : (
        <section id="mentor" aria-label="Cuplikan Socratic AI Mentor">
          <ChatPreview />
        </section>
      )}

      <div className="pg-bottom-paper-gap" aria-hidden="true" />
    </div>
  );
}
