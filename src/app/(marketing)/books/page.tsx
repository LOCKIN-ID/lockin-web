import type { Metadata } from "next";

import "./books.css";
import { books } from "@/content/books";
import { resolveSeries } from "@/content/decks";
import { BookShelfCatalog } from "@/components/marketing/book-shelf-catalog";
import { DeckShelf } from "@/components/marketing/deck-shelf";

export const metadata: Metadata = {
  title: "Katalog E-Books & Interactive Manuals | LOCK.IN",
  description:
    "Katalog seri e-book interaktif untuk developer. 15-25 halaman padat, sandbox 4 bahasa di peramban, tantangan QR fisik, dan sistem bimbingan Socratic AI.",
};

interface BooksPageProps {
  searchParams: Promise<{ tier?: string; series?: string }>;
}

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const { tier, series } = await searchParams;
  const activeTier = tier?.toLowerCase() ?? "all";

  return (
    <div className="books-page-root">
      <BookShelfCatalog books={books} initialTier={activeTier} />
      <DeckShelf initialSeries={resolveSeries(series)} />
      <div className="books-bottom-paper-gap" aria-hidden="true" />
    </div>
  );
}
