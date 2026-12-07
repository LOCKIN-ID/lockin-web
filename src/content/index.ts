export { books, getBook, bookSlugs } from "./books";
export { assertBookContent, assertBooksContent } from "./assert";
export {
  SERIES,
  decks,
  assertDecks,
  deckBySlug,
  decksBySeries,
  isDeck,
  deckPrice,
  resolveSeries,
  deckSpineLabel,
} from "./decks";
export type { Deck, DeckLevel, DeckSeries, DeckSeriesMeta } from "./decks";
export { defineBook, printPageCount, chapterPageCount, FRONT_MATTER_PAGES, CHEATSHEET_PAGES } from "./define";
export type * from "./types";
