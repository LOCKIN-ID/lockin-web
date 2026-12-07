import type { Metadata } from "next";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { books } from "@/content/books";
import { bookPrice } from "@/content/plans";
import { accessFor, canOpen } from "@/lib/entitlements";
import { BookPlate } from "@/components/app/book-plate";
import { DeckPlate } from "@/components/app/deck-plate";
import { SERIES, decks } from "@/content/decks";

export const metadata: Metadata = {
  title: "My Library | LOCK.IN",
  description: "Your owned and accessible e-books and study materials.",
};

export default async function LibraryPage() {
  const session = await requireUser();
  const userId = session.user.id;

  const [access, progressRows] = await Promise.all([
    accessFor(userId),
    prisma.readingProgress.findMany({
      where: { userId, completedAt: { not: null } },
      select: { bookSlug: true },
    }),
  ]);

  const progressBySlug = progressRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.bookSlug] = (acc[row.bookSlug] ?? 0) + 1;
    return acc;
  }, {});

  const isOpen = (slug: string) => canOpen(access, { slug, priceIdr: bookPrice(slug) });

  const openBooks = books.filter((book) => isOpen(book.slug));
  // A deck has no chapters to track, so it gets its own shelf: without it the checkout's
  // "Buka library" lands on a page that never mentions what was just bought.
  const ownedDecks = decks.filter((deck) =>
    canOpen(access, { slug: deck.slug, priceIdr: SERIES[deck.series].priceIdr }),
  );
  // The filled control belongs to the book the reader is already inside.
  const primarySlug =
    openBooks.length > 0
      ? openBooks.reduce((best, book) =>
          (progressBySlug[book.slug] ?? 0) > (progressBySlug[best.slug] ?? 0) ? book : best,
        ).slug
      : undefined;

  return (
    <div className="dash">
      <header className="page-intro">
        <h1 className="title-display">My Library</h1>
        <p className="context-line">
          {openBooks.length + ownedDecks.length} dari {books.length + decks.length} koleksi
          terbuka · {progressRows.length} bagian selesai
        </p>
      </header>

      <div className="cols-3">
        {books.map((book) => {
          const open = isOpen(book.slug);
          const total = book.chapters.reduce((sum, ch) => sum + ch.sections.length, 0);

          return (
            <BookPlate
              key={book.slug}
              book={book}
              href={open ? `/app/books/${book.slug}` : "/pricing"}
              unlocked={open}
              done={progressBySlug[book.slug] ?? 0}
              total={total}
              price={bookPrice(book.slug)}
              primary={book.slug === primarySlug}
              note={book.promise}
            />
          );
        })}
      </div>

      {ownedDecks.length > 0 ? (
        <section className="dash-shelf" aria-labelledby="library-decks-title">
          <div className="dash-head">
            <h2 id="library-decks-title" className="dash-head__title">
              Deck cetak
            </h2>
            <span className="context-line">{ownedDecks.length} modul terbuka</span>
          </div>
          <div className="cols-3">
            {ownedDecks.map((deck) => (
              <DeckPlate key={deck.slug} deck={deck} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}