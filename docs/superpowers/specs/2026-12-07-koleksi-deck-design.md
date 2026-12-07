# Design: the deck collection on `/books`

Date: 2026-12-07
Status: awaiting owner approval

## Intent

26 print decks arrived as PDFs (`drive-download-20261130T013034Z-1-001.zip`, 10 MB, 9 pages each,
three series). They should be readable from the website as a collection beside the three interactive
e-books, with real titles taken from each deck's own cover and a spine colour per series.

Owner's words: "tambahkan koleksi ebook yang ada di website dari <zip>, dan sesuaikan judul dan warna nya".
Chosen shape: a shelf and a series filter on `/books`, next to the interactive e-books. Chosen access: paid.

## What exists today

- A book is a content module (`src/content/books/*.ts`, chapters, sections, quests, sandbox) plus a `Book`
  row seeded from `BOOK_CATALOG` in `prisma/seed.ts`.
- `Book` rows are read on four surfaces only: `/admin/books` (table of every row), the reader shell
  `src/app/(app)/app/books/[slug]/page.tsx` (`pdfPath` → "has PDF"), the checkout quote
  (`src/lib/payments/order.ts` `quoteFor`, any *published* row), and `tests/payments.test.ts`.
- Money is generic over slugs: `quoteFor` prices any published row, `settleOrder` writes
  `Entitlement { kind: "book", refId: slug }`, `canOpen`/`gateFor` answer for any `{ slug, priceIdr }`.
  `all_books` and `pro` unlock everything.
- The reader surfaces are content-driven: `/app/library`, the dashboard shelf, `/print/books/*`,
  `book-exhibition`, `BookPlate`, `roadmap`, the tutor context and the PDF route all go through
  `getBook()` and the `books` array. A `Book` row without a content module is invisible to all of them.
- `/books` renders `BookShelfCatalog` (3D spines, filter pills, syllabus/quests popup) from `books`.
  `src/components/motion/bookshelf.tsx` is generic over `{ id, title, color, textColor?, coverImage?, thickness? }`
  and typesets a cover when `coverImage` is absent.

**Consequence: no schema change and no migration.** "Is this slug a deck?" is answered by the new content
table, exactly as "is this slug an e-book?" is answered by `getBook()` today. `Book.tier` is a plain SQLite
string (a comment, not a constraint), the tests enumerate the content `books` array and nothing else, and the
three existing books are untouched.

## Goals

1. All 26 decks visible and openable from `/books`, grouped by series, without touching the three e-books.
2. Titles, blurbs, levels, minute counts and page counts read from each PDF's cover, never re-typed by hand.
3. A distinct spine colour per series, drawn from the design tokens only.
4. Buying a deck works end to end: checkout, entitlement, a confirmation that leads somewhere, then the
   gated PDF.
5. No new image assets: covers are typeset from title + colour.

## Non-goals

- No interactive content for decks: no chapters, sections, quests, sandbox, cheat sheet, or XP.
- No change to the three interactive books, their pages, or their prices.
- Decks do not enter `/app/library`, the dashboard shelf, the print pages, or the roadmap. Those read the
  content modules, and a deck has none.
- No per-deck cover art, no new fonts, no new CSS vocabulary.
- No `storage/`-based private serving (the deployed Worker only serves `.open-next/assets`).

## Anti-goals

- 26 spines in one row: the shelf width and the mobile layout must stay sane (R-03).
- A deck that looks like an interactive book but has nothing behind it: no dead "Baca" button, no fake
  syllabus tab, and above all no purchase that ends on a 404.
- Invented data: every title, blurb, level and count comes from the PDFs; every price is one number in one
  table.
- Silently shipping paid decks behind a URL anyone can guess (see Known hole).

## Approaches considered

1. **Full e-books** (chapters + quests per deck). Rejected: the source is a 9-page print deck, so content
   would be authored from scratch, roughly 230 sections. Weeks of writing, not an import.
2. **Static collection, no commerce** (a gallery of 26 PDFs). Rejected by the owner: the decks belong inside
   the existing price ladder, not in a free side door.
3. **Deck catalogue beside the e-books, priced through the existing generic money path** (chosen). Decks get
   `Book` rows seeded from a content table, so checkout, entitlements and the gate keep working with no new
   commerce code; the shelf gains a second band, a series filter, and a popup of its own.

## The design

### Data: `src/content/decks.ts`

The single source of truth for the 26 decks, read at import by the page, the seed, the checkout return and
the PDF route.

```ts
export type DeckSeries = "aie" | "harness" | "modul";

export interface Deck {
  slug: string;      // "aie-01-llm-dari-dalam" (from the filename, so the PDF name matches)
  code: string;      // "LCK-AIE-01", the document code printed on the cover
  series: DeckSeries;
  title: string;     // the cover's title
  blurb: string;     // the cover's opening paragraph, copy-edited to the project's copy rules
  level: "beginner" | "intermediate" | "advanced" | "expert";  // the cover's LEVEL line, as printed
  minutes: number;   // "22 menit fokus"
  pageCount: number; // 9
}

export const SERIES: Record<DeckSeries, {
  label: string; spine: string; text: string; band: "forest" | "taupe" | "paper"; promise: string;
  priceIdr: number; compareAtIdr: number;
}>;

export function deckBySlug(slug: string): Deck | undefined;
export function decksBySeries(series: DeckSeries): Deck[];
export function isDeck(slug: string): boolean;
```

- 26 entries, generated from the PDFs once (see Appendix) and reviewed.
- `assertDecks()` at import, called from `src/content/assert.ts` beside `assertBooksContent`: unique slugs,
  unique codes, every series has colour, promise and price, `pageCount > 0`, `minutes > 0`, slug lowercase.

### Prices and colours (one table, one edit each)

| Series | Decks | Spine | Text | Band token | Price | Compare-at |
|---|---|---|---|---|---|---|
| AI Engineering (`aie`) | 12 | `#294A31` (`--color-ink`) | `--color-paper` | `forest` | Rp29.000 | Rp49.000 |
| Harness (`harness`) | 10 | `#B3998A` (`--color-taupe`) | `--color-ink` | `taupe` | Rp29.000 | Rp49.000 |
| Industrial Automation (`modul`) | 4 | `#E5E0D5` (paper-3) | `--color-ink` | `paper` | Rp29.000 | Rp49.000 |

Reason for three tones: a reader scanning the shelf has to tell the series apart at a glance, and each spine
must survive next to the three existing books. Mint stays what `DESIGN.md` says it is, the selected tab and
the primary action, never a surface. The decks sit in their own band, so taupe and cream appearing twice is
deliberate.

Price per deck, not per series: one number per row in this table, no other code changes, and the store's
existing `all_books`/`pro`/lifetime plans already unlock every deck.

### Seeding: `prisma/seed.ts`

A second loop beside `BOOK_CATALOG`: for each deck upsert one `Book` row.

| Column | Deck value |
|---|---|
| `slug` | `deck.slug` |
| `title` | `deck.title` |
| `tier` | `deck.level`, with `advanced` folded to `expert` so the column stays inside its documented domain |
| `levelLabel` | `"<series label> · Deck <nn>"`, e.g. `AI Engineering · Deck 01` |
| `blurb` | `deck.blurb` (verbatim, from the cover) |
| `promise` | `SERIES[series].promise` (one sentence per series) |
| `pageCount` | `deck.pageCount` |
| `priceIdr`, `compareAtIdr` | from `SERIES` |
| `coverPath` | `""`; nothing renders it, decks ship no cover art |
| `bandToken` | `SERIES[series].band`, as above |
| `pdfPath` | `/api/ebooks/<slug>.pdf` route link, same shape as the three books |
| `publishedAt` | now |
| `sortOrder` | `100 + index` (after the three books) |

`src/lib/validation.ts` `adminBookSchema` gains `paper` in its `bandToken` enum, so the admin edit form still
accepts every row the seed writes.

### Commerce: reuse, do not extend

- The PDF route gains one fallback before its gate: if `getBook(slug)` misses and `deckBySlug(slug)` hits,
  price the deck from `SERIES`; then the existing `accessFor` → `canOpen` decision runs unchanged. Unknown
  slug stays a 404.
- `src/app/(marketing)/pricing/actions.ts`: for a deck slug the signed-out `next` becomes
  `/books?series=<series>`, since a deck has no content page to return to.
- `src/app/(app)/app/upgrade/checkout/[orderId]/page.tsx`: the primary action for an item that is a deck is
  `Buka PDF` (the gated route), not `/app/books/<slug>` (which 404s for a deck), and the item links back to
  `/books?series=<series>`. This is the dead-button the design would otherwise ship.

### Reading surface: a second band on `/books`

- Below the existing shelf: a "Koleksi Deck" band with series tabs, `AI Engineering · 12`, `Harness · 10`,
  `Industrial Automation · 4`, the first tab default. One series at a time keeps the spine row inside a
  320 px viewport, which is why the tabs are not optional.
- Spines reuse `@/components/motion/bookshelf` with `color`/`textColor` from `SERIES` and no `coverImage`,
  so the cover is typeset from the title and the series label. Thickness uniform, 46 px.
- New sibling component `src/components/marketing/deck-shelf.tsx`, rather than threading a union through
  `BookShelfCatalog`: the popup differs (no syllabus, no quests) and the existing component just shipped.
  It reuses the `.book-preview-*` classes from `books.css`, so no new CSS vocabulary.
- Spine label: short code plus the title's first clause before `:`, e.g. `AIE-01 · LLM dari Dalam`
  (the spine drops the `LCK-` prefix for width; the popup prints the full document code). Falls back to the
  whole title when there is no colon.
- Deck popup: series label + full `code`, the level word as printed on the cover, title, blurb,
  `9 halaman · 22 menit`, price, and one primary action, `Beli · Rp29.000`, posting the existing checkout
  action with `bookSlug`. No access check on `/books`: the interactive shelf's popup does not do one either,
  and `quoteFor` already answers "already in your library" in a sentence. The gate is enforced when the PDF
  is opened, which is the confirmation page's job (see Commerce).

### Files

| File | Change |
|---|---|
| `src/content/decks.ts` | new: 26 decks, `SERIES`, `assertDecks`, `deckBySlug`, `decksBySeries` |
| `src/content/assert.ts` | call `assertDecks` |
| `src/content/index.ts` | re-export the deck table |
| `public/ebooks/<slug>.pdf` | 26 files copied from the zip, committed |
| `.gitignore` | stop ignoring the deck PDFs (`!public/ebooks/{aie,he,modul}-*.pdf`); the three book PDFs stay ignored |
| `prisma/seed.ts` | seed deck rows |
| `src/lib/validation.ts` | `bandToken` enum gains `paper` |
| `src/app/api/ebooks/[slug]/pdf/route.ts` | deck price fallback |
| `src/app/(marketing)/pricing/actions.ts` | signed-out `next` for a deck |
| `src/app/(app)/app/upgrade/checkout/[orderId]/page.tsx` | deck order leads to the PDF, not to a 404 |
| `src/components/marketing/deck-shelf.tsx` | new: series tabs, shelf, deck popup |
| `src/app/(marketing)/books/page.tsx` | render the deck band |
| `tests/content.test.ts` | one case for `assertDecks` |

Knock-on that needs no code: `/admin/books` will list 26 more rows (tier, price, PDF chip). That is the
honest picture of the catalogue; the deck popup, not the admin table, is where a deck is sold.

## Known holes

1. **Static asset, no gate.** Anything in `public/` is served as a static asset, so `/ebooks/<slug>.pdf`
   answers without any entitlement check. Already true of the three paid books; this change adds 26 files to
   the same exposure. Closing it means private storage (R2/KV) plus a route that never falls back to the
   asset. Its own piece of work; this design does not claim to fix it.
2. **Attribution.** Every deck cover prints `TECHNOPRENEURSHIP · KELOMPOK 4 · TI-3B`. The site does not
   currently show those credits anywhere; the decks are published under the owner's name. Not changed here.

## Verification

1. `assertDecks` covered by one vitest case: uniqueness, prices, colours, `pageCount > 0`.
2. `npm run lint`, `npx tsc --noEmit`, `npm test` — `tests/content.test.ts` must still pass untouched for the
   three books.
3. `npm run db:seed`, then a query showing 26 deck rows published with the expected price.
4. Route check for one deck slug: anonymous → 401, signed in without entitlement → 403, with the entitlement
   → 200 `application/pdf`.
5. Checkout check: buy a deck with the mock gateway, land on the confirmation, follow its primary action, and
   get the PDF rather than a 404.
6. Visual check of `/books` in a browser: tabs switch the band, no horizontal overflow at 320/768/1280, spine
   text legible, popup keyboard-reachable with a visible focus ring and Escape to close.

## Resolved with the owner (2026-12-07)

1. **PDFs in git: commit them.** `.gitignore:54` ignores `public/ebooks/*.pdf` because the three book PDFs are
   generated from `/print/books/<slug>`; the decks have no generator, so ignoring them would ship a visible
   collection whose PDFs 404 on any deploy that does not come from the machine holding the zip. The 26 files
   are added to the repo (+10 MB) and `.gitignore` keeps ignoring only the three generated ones.
2. **Price: per deck.** Rp29.000 each, `compareAtIdr` Rp49.000, one row per deck in `SERIES`.
3. **Blurbs: copy-edited, not verbatim.** Six of the 26 covers carry characters the project's copy rules ban:
   `—` in AIE-07, AIE-08, Modul-01, Modul-04, and curly quotes in Modul-02, Modul-03. They are rewritten to
   comma, period, or parentheses, keeping every fact and the author's voice; the edit is listed in the plan so
   it can be reviewed line by line.

## Appendix: where the 26 rows come from

Extracted from page 1 of each PDF with PyMuPDF (`get_text("dict")` per line, reading order): title = the
steps at 27 pt, blurb = the block at 10.4 pt, `code` = the `KODE DOKUMEN:` line, level = the `LEVEL:` token,
minutes = the `NN menit fokus` line, pages = the document page count (9 for all 26), slug = the filename stem
lowercased with `_` → `-`. Source zip:
`D:\Kuliah\Semester 5\Technopreneurship\drive-download-20261130T013034Z-1-001.zip`.

Series split, verified: AI Engineering 12 (LCK-AIE-01..12), Harness 10 (LCK-HE-01..10),
Industrial Automation 4 (LCK-M01..M04, document codes `LCK-M01-OPLC`, `LCK-M02-TCNT`, `LCK-M03-ISFS`,
`LCK-M04-PYOT`). Levels printed on the covers: beginner, intermediate, expert, and one `advanced` (M03).
