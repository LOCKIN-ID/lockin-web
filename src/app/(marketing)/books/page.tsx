import type { Metadata } from "next";

import "./books.css";
import { books } from "@/content/books";
import { BookShelfCatalog } from "@/components/marketing/book-shelf-catalog";

export const metadata: Metadata = {
  title: "Katalog E-Books & Interactive Manuals | LOCK.IN",
  description:
    "Katalog seri e-book interaktif untuk developer. 15-25 halaman padat, sandbox 4 bahasa di peramban, tantangan QR fisik, dan sistem bimbingan Socratic AI.",
};

interface BooksPageProps {
  searchParams: Promise<{ tier?: string }>;
}

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const { tier } = await searchParams;
  const activeTier = tier?.toLowerCase() ?? "all";

  return (
    <div className="books-page-root">
      <BookShelfCatalog books={books} initialTier={activeTier} />
      <div className="books-bottom-paper-gap" aria-hidden="true" />
    </div>
  );
}
