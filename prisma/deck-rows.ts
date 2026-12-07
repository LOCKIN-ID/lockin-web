import { SERIES, decksBySeries, type Deck } from "../src/content/decks";

/**
 * The `Book` row one deck owns.
 *
 * A deck has no content module: for it the row *is* the whole product, so this mapping is
 * the only thing that turns a deck into something the till can sell. It sits beside the
 * seed instead of inside it because `prisma/seed.ts` runs `main()` on import, and a mapping
 * worth testing should not drag a database behind it.
 *
 * `index` is the deck's position in the whole table, which is what `sortOrder` keeps it
 * after the three books; the label counts inside its own series, which is what a reader
 * sees ("Harness · Deck 01", not "Harness · Deck 13").
 */
export function deckBookRow(deck: Deck, index: number) {
  const series = SERIES[deck.series];
  const inSeries = decksBySeries(deck.series).indexOf(deck) + 1;

  return {
    title: deck.title,
    // The covers print four level words; the column documents three, and "advanced"
    // is "expert" the way the covers already use it.
    tier: deck.level === "advanced" ? "expert" : deck.level,
    levelLabel: `${series.label} · Deck ${String(inSeries).padStart(2, "0")}`,
    blurb: deck.blurb,
    promise: series.promise,
    pageCount: deck.pageCount,
    priceIdr: series.priceIdr,
    compareAtIdr: series.compareAtIdr,
    coverPath: "",
    bandToken: series.band,
    pdfPath: `/api/ebooks/${deck.slug}/pdf`,
    publishedAt: new Date(),
    sortOrder: 100 + index,
  };
}
