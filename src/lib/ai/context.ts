import { getBook } from "@/content/books";
import { HELP_ARTICLES } from "@/content/help";
import type { TutorContext } from "./socratic";

export interface BookContextSelection {
  bookSlug: string;
  chapterId?: string;
}

export interface BookCitation {
  id: string;
  title: string;
  url: string;
  snippet: string;
}

export interface MultiBookContextResult {
  promptBlock: string;
  citations: BookCitation[];
  primaryTutorContext: TutorContext;
  summaryLabels: string[];
}

const RUNTIME_BY_BOOK: Record<string, string> = {
  beginner: "Browser HTML/CSS Sandbox",
  intermediate: "JavaScript Web Worker Sandbox",
  expert: "Python Pyodide & Linux BusyBox WASM",
};

/**
 * Builds context for the Socratic AI tutor.
 * Capped at 6 KB to ensure fast streaming and strict token hygiene.
 */
export function buildTutorContext(
  bookSlug?: string,
  chapterId?: string,
  sectionId?: string,
): TutorContext {
  if (!bookSlug) return {};

  const book = getBook(bookSlug);
  if (!book) return {};
  const chapter = chapterId ? book.chapters.find((ch) => ch.id === chapterId) : book.chapters[0];
  const section = sectionId && chapter ? chapter.sections.find((s) => s.id === sectionId) : undefined;
  const keywords = book.cheatsheets.map((cs) => cs.term);
  const hints = chapter?.checkpoint?.items?.map((it) => it.hint) ?? [];

  return {
    bookSlug: book.slug,
    bookTitle: book.title,
    chapterId: chapter?.id,
    chapterTitle: chapter?.title,
    sectionId: section?.id,
    sectionTitle: section?.title,
    keywords: keywords.slice(0, 15),
    hints: hints.slice(0, 5),
  };
}

/**
 * Builds a structured multi-book environment context for the `/chat` workspace,
 * supporting whole books and/or specific chapters selected by the learner.
 */
export function buildMultiBookContext(
  selections: BookContextSelection[],
): MultiBookContextResult {
  if (!selections || selections.length === 0) {
    return {
      promptBlock:
        "Tidak ada buku yang dilampirkan. Jika pertanyaan menyangkut modul LOCK.IN (Beginner HTML/CSS, Intermediate JS, atau Expert Python/Linux Shell), ingatkan pengguna dengan ramah bahwa mereka dapat menambahkan konteks buku di bar prompt, lalu tetap bimbing secara Socratic.",
      citations: [],
      primaryTutorContext: {},
      summaryLabels: [],
    };
  }

  const parts: string[] = [];
  const citations: BookCitation[] = [];
  const summaryLabels: string[] = [];
  let primaryTutorContext: TutorContext = {};

  for (const sel of selections.slice(0, 6)) {
    const book = getBook(sel.bookSlug);
    if (!book) continue;

    const runtime = RUNTIME_BY_BOOK[book.slug] ?? "Browser Sandbox";
    const chapter = sel.chapterId
      ? book.chapters.find((ch) => ch.id === sel.chapterId)
      : undefined;

    if (!primaryTutorContext.bookSlug) {
      primaryTutorContext = buildTutorContext(book.slug, chapter?.id);
    }

    if (chapter) {
      const label = `${book.slug.toUpperCase()} · ${chapter.title}`;
      summaryLabels.push(label);
      const sectionList = chapter.sections
        .map((s) => `- ${s.title}: ${s.body.filter((b) => b.kind === "keyword").map((b) => (b.kind === "keyword" ? b.term : "")).filter(Boolean).join(", ") || `${s.minutes}m`}`)
        .join("\n");
      const hints = chapter.checkpoint.items.map((it) => it.hint).slice(0, 3);
      parts.push(
        `[Konteks Buku: ${book.title} (${book.levelLabel}) | Runtime: ${runtime}]\n` +
          `Bab dipilih: ${chapter.title}\n` +
          `Target Bab: ${chapter.goal}\n` +
          `Bagian:\n${sectionList}\n` +
          (hints.length ? `Petunjuk Checkpoint: ${hints.join(" | ")}\n` : "") +
          `Cheatsheet terkait: ${book.cheatsheets.slice(0, 8).map((c) => c.term).join(", ")}`,
      );
      citations.push({
        id: `${book.slug}-${chapter.id}`,
        title: `${book.title.split(":")[0]}: ${chapter.title}`,
        url: `/books/${book.slug}`,
        snippet: chapter.goal,
      });
    } else {
      const label = `${book.title.split(":")[0]} (Semua Bab)`;
      summaryLabels.push(label);
      const chaptersOverview = book.chapters
        .map((ch, idx) => `${idx + 1}. ${ch.title} — ${ch.goal}`)
        .join("\n");
      parts.push(
        `[Konteks Buku: ${book.title} (${book.levelLabel}) | Runtime: ${runtime}]\n` +
          `Ringkasan: ${book.promise}\n` +
          `Daftar Bab:\n${chaptersOverview}\n` +
          `Kata kunci utama: ${book.cheatsheets.slice(0, 12).map((c) => c.term).join(", ")}`,
      );
      citations.push({
        id: book.slug,
        title: book.title,
        url: `/books/${book.slug}`,
        snippet: book.promise,
      });
    }
  }

  // Cap total context block at ~7500 chars to keep free model prompts fast & focused.
  const promptBlock = parts.join("\n\n---\n\n").slice(0, 7500);

  return {
    promptBlock,
    citations,
    primaryTutorContext,
    summaryLabels,
  };
}

export function buildSocraticSystemPrompt(contextBlock: string): string {
  return [
    "Kamu adalah Tutor AI Socratic resmi untuk platform belajar coding interaktif LOCK.IN.",
    "Aturan wajib Socratic Prompting:",
    "1. DILARANG memberikan solusi kode lengkap atau jawaban jadi secara langsung saat pengguna meminta dibuatkan atau dijawabkan tugasnya.",
    "2. Bimbing pengguna secara bertahap: (a) pahami dan rumuskan ulang tujuan mereka, (b) kaitkan dengan konsep, bab, atau keyword yang relevan dari konteks buku LOCK.IN yang dipilih, (c) jika perlu beri contoh mikro 2-4 baris dengan data/variabel BERBEDA, dan (d) akhiri dengan 1-2 pertanyaan pemantik agar pengguna berpikir dan mencoba di sandbox.",
    "3. Jawab dengan bahasa yang sama dengan pertanyaan pengguna (Bahasa Indonesia atau Inggris), ringkas, jelas, dan teknis tanpa basa-basi.",
    "4. Gunakan lingkungan buku berikut sebagai acuan utama:",
    contextBlock,
  ].join("\n\n");
}

/**
 * Context for support persona: retrieves matching help articles using keyword overlap scoring.
 */
export function buildSupportContext(query: string): string {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);

  const scored = HELP_ARTICLES.map((article) => {
    let score = 0;
    const hay = `${article.title} ${article.summary} ${article.keywords}`.toLowerCase();
    for (const w of words) {
      if (hay.includes(w)) score++;
    }
    return { article, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3).filter((s) => s.score > 0);

  if (top.length === 0) {
    return "No directly matching articles. Escalate to opening a ticket or WhatsApp.";
  }

  return top
    .map((s) => `Article: ${s.article.title}\nSummary: ${s.article.summary}\nURL: /help/${s.article.slug}`)
    .join("\n\n");
}
