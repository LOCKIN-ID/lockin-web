# Deck collection on `/books` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the 26 print decks of the zip on `/books` as a series-filtered shelf beside the three interactive e-books, sold per deck through the existing checkout, entitlement and gated-PDF machinery.

**Architecture:** A new content table `src/content/decks.ts` is the single source of truth for the 26 decks (slug, document code, series, title, blurb, level, minutes, pages) and their series-level price and spine colour. `prisma/seed.ts` writes one `Book` row per deck, which makes the existing generic money path (quote → entitlement → `canOpen`) work unchanged; a new sibling component renders the deck band on `/books`, and the PDF route and the order-confirmation page learn that a slug can be a deck.

**Tech Stack:** Next.js (app router), TypeScript, Prisma 7 + SQLite, better-auth, motion/react for the shelf, vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-koleksi-deck-design.md`

## Global Constraints

- No new runtime dependency. No schema change, no migration: "is this slug a deck?" is answered by `deckBySlug()`, not by a column.
- Colours come only from the three values in `SERIES` (`#294A31`, `#B3998A`, `#E5E0D5`). Mint stays the selected state and the primary action, never a surface.
- Copy the agent writes carries no em dash (`—`) and no curly quotes. The six cover blurbs listed in Task 1 are copy-edited before they enter `decks.ts`.
- No new image assets: spines and covers are typeset from title, code and colour.
- Reuse the class vocabulary in `src/app/(marketing)/books/books.css` (`bookshelf-stage-band`, `shelf-filter-list`/`shelf-filter-btn`, `shelf-ledge`, `bookshelf-quick-strip`/`bookshelf-quick-pill`, `book-preview-backdrop`, `book-modal-*`). Add CSS only if a class is genuinely missing, next to the shelf block, and never a second way to say the same thing.
- The three interactive books keep working untouched: `books`, `getBook`, `bookPrice`, `BOOK_PRICES` and the `books` array stay exactly as they are.
- Marketing surfaces stay reachable at 320 px width: no horizontal overflow, 44 px tap targets.
- Work on the current branch `update-minggu-4`. Commit messages follow the repo's style (`feat(marketing): …`, `content: …`, `fix(api): …`).

## Review Focus

Most likely to bite a person using this, most likely first. Each line is pinned by the test named beside it.

1. A deck row points at a PDF that was never copied in or never committed: the collection renders, the buyer pays, the file 404s. Pinned by the committed-file test in Task 2.
2. Buying a deck already in the library, or paying twice: pinned by the "refuses a deck already in the library" case in Task 3 and the manual purchase in Task 5.
3. A signed-out deck purchase that lands on a 404 after login (`/books/<deck>` has no page). Pinned by the `next` assertion in Task 5.
4. A stale or hand-typed `?series=` value that blanks the band instead of falling back. Pinned by the `resolveSeries` cases in Task 1.
5. 26 spines rendered in one row, or the popup unreachable by keyboard: pinned by the 320 px browser check in Task 6.

---

### Task 1: The deck table

**Files:**
- Create: `src/content/decks.ts`
- Modify: `src/content/assert.ts` (add `assertDecks`), `src/content/index.ts` (re-export)
- Test: `tests/content.test.ts` (new `describe("the shipped decks")` block)

**Interfaces:**
- Produces (everything later tasks use):
  - `type DeckSeries = "aie" | "harness" | "modul"`
  - `interface Deck { slug: string; code: string; series: DeckSeries; title: string; blurb: string; level: "beginner" | "intermediate" | "advanced" | "expert"; minutes: number; pageCount: number }`
  - `const SERIES: Record<DeckSeries, { label: string; spine: string; text: string; band: "forest" | "taupe" | "paper"; promise: string; priceIdr: number; compareAtIdr: number }>`
  - `const decks: Deck[]`
  - `deckBySlug(slug: string): Deck | undefined`
  - `decksBySeries(series: DeckSeries): Deck[]`
  - `isDeck(slug: string): boolean`
  - `deckPrice(slug: string): number | null`
  - `resolveSeries(value: string | undefined): DeckSeries`
  - `deckSpineLabel(deck: Deck): string`
  - `assertDecks(decks: Deck[]): void`

- [ ] **Step 1: Write the failing tests**

The imports go at the top of `tests/content.test.ts`, beside the file's other `../src/content/...` imports; the `describe` block goes after the existing `describe("the shipped books")`:

```ts
import { decks, deckBySlug, deckPrice, deckSpineLabel, resolveSeries, SERIES } from "../src/content/decks";
import { assertDecks } from "../src/content/assert";

describe("the shipped decks", () => {
  it("holds 26 decks, 12 / 10 / 4 across the three series, each slug and code once", () => {
    expect(decks).toHaveLength(26);
    expect(decks.filter((d) => d.series === "aie")).toHaveLength(12);
    expect(decks.filter((d) => d.series === "harness")).toHaveLength(10);
    expect(decks.filter((d) => d.series === "modul")).toHaveLength(4);
    expect(new Set(decks.map((d) => d.slug)).size).toBe(26);
    expect(new Set(decks.map((d) => d.code)).size).toBe(26);
    for (const deck of decks) {
      expect(deck.slug).toMatch(/^[a-z0-9-]+$/);
      expect(deck.pageCount).toBe(9);
      expect(deck.minutes).toBeGreaterThanOrEqual(10);
      expect(deck.title.length).toBeGreaterThan(10);
    }
  });

  it("sells every deck for one series price, in a brand tone", () => {
    for (const [series, meta] of Object.entries(SERIES)) {
      expect(meta.priceIdr).toBe(29000);
      expect(meta.compareAtIdr).toBe(49000);
      expect(meta.spine).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(meta.promise.length).toBeGreaterThan(20);
      expect(series).toMatch(/^(aie|harness|modul)$/);
    }
    expect(deckPrice("aie-01-llm-dari-dalam")).toBe(29000);
    expect(deckPrice("not-a-deck")).toBeNull();
  });

  it("quotes copy the project's rules allow: no em dash, no curly quotes", () => {
    for (const deck of decks) {
      expect(deck.blurb).not.toMatch(/[—‘’“”]/);
    }
  });

  it("names a spine from the code without the LCK- prefix", () => {
    const deck = deckBySlug("aie-01-llm-dari-dalam");
    expect(deck).toBeDefined();
    expect(deckSpineLabel(deck!)).toBe("AIE-01 · LLM dari Dalam");
    expect(deckSpineLabel({ ...deck!, title: "Pelatihan dan Sampling" })).toBe("AIE-01 · Pelatihan dan Sampling");
  });

  it("falls back to the first series on a stale filter value", () => {
    expect(resolveSeries("harness")).toBe("harness");
    expect(resolveSeries("modul")).toBe("modul");
    expect(resolveSeries("nope")).toBe("aie");
    expect(resolveSeries(undefined)).toBe("aie");
  });

  it("refuses a table that drifts: duplicate slug, zero price, unknown series", () => {
    const one = decks[0];
    expect(() => assertDecks([one, one])).toThrow(/duplicate deck slug/);
    expect(() => assertDecks([{ ...one, minutes: 0 }])).toThrow(/minutes/);
    expect(() => assertDecks([{ ...one, series: "nope" as never }])).toThrow(/series/);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content.test.ts`
Expected: FAIL, `Cannot find module '../src/content/decks'`.

- [ ] **Step 3: Generate the 26 rows from the PDFs**

The zip is the source: `D:\Kuliah\Semester 5\Technopreneurship\drive-download-20261130T013034Z-1-001.zip`. Extract it to a scratch folder, then run this script there (PyMuPDF is installed) and paste its rows into `decks.ts`:

```python
import pymupdf, glob, re, os
SERIES = {"AIE": "aie", "HE": "harness", "Modul": "modul"}
for f in sorted(glob.glob("*.pdf")):
    d = pymupdf.open(f); p = d[0]
    lines = [(round(l["spans"][0]["size"], 1), "".join(s["text"] for s in l["spans"]).strip())
             for b in p.get_text("dict")["blocks"] for l in b.get("lines", []) if "".join(s["text"] for s in l["spans"]).strip()]
    code = next(t.split(":", 1)[1].strip() for sz, t in lines if t.startswith("KODE DOKUMEN"))
    level = next(t.split("LEVEL:")[1].strip() for sz, t in lines if "LEVEL:" in t).lower()
    title = re.sub(r"\s+", " ", " ".join(t for sz, t in lines if sz >= 20)).strip()
    blurb = re.sub(r"\s+", " ", " ".join(t for sz, t in lines if 9.5 <= sz < 20)).strip()
    minutes = int(next(re.search(r"(\d+)\s*menit fokus", t).group(1) for sz, t in lines if re.search(r"\d+\s*menit fokus", t)))
    stem = os.path.splitext(f)[0]
    slug = re.sub(r"^lockin-", "", stem.lower().replace("_", "-"))
    series = SERIES[[k for k in SERIES if k.lower() in stem.lower()][0]]
    print(f'  {{ slug: "{slug}", code: "{code}", series: "{series}", level: "{level}", minutes: {minutes}, pageCount: {d.page_count},')
    print(f'    title: "{title}",')
    print(f'    blurb: "{blurb}" }},')
    d.close()
```

Six of the 26 blurbs carry characters the project's copy rules ban and were rewritten by hand. Use these, not the script's output, for those six:

| Deck | Rewritten blurb |
|---|---|
| `aie-07-tool-mcp` | Sampai sini model hanya membaca. Tool calling membuatnya bisa meminta sesuatu dikerjakan, tetapi karena permintaannya datang dari model, setiap argumen harus dianggap tidak tepercaya. |
| `aie-08-agent-loop-memori` | Chatbot menjawab sekali. Agen mengulang sampai tujuannya tercapai, dan karena mengulang, ia butuh batas, state, dan memori. Modul ini membangun siklus itu dengan delapan langkah dan satu titik pemulihan. |
| `modul-01-openplc-v2` | Fondasi Otomasi Industri, I/O Mapping, dan komunikasi Modbus TCP/IP: padat substansi teknis, langsung terhubung ke simulasi praktik nyata. |
| `modul-02-timer-counter-sequence` | Lanjutan Modul 01: dari kapan output ON menjadi berapa lama, berapa kali, dan dalam urutan apa, diuji di OpenPLC dengan plant virtual Factory I/O. |
| `modul-03-interlock-fsm-safety` | Modul penutup seri kendali: dari output mana yang ON menjadi perintah mana yang tidak boleh terjadi bersamaan, state mana yang sedang aktif, dan apa yang harus dilakukan ketika sinyal gagal. |
| `modul-04-python-otomasi` | Modul penutup seri: controller sudah bicara Modbus, plant sudah bergerak. Sekarang datanya diolah: log dibaca sebagai data, loop dijaga agar tidak berputar tanpa henti, dan perintah dikirim dalam bentuk yang bisa dibaca mesin lain. |

- [ ] **Step 4: Write `src/content/decks.ts`**

Above the table: the `DeckSeries` and `Deck` types, the doc comment naming the zip and the extraction (one line), and `SERIES`:

```ts
export const SERIES: Record<DeckSeries, {...}> = {
  aie: { label: "AI Engineering", spine: "#294A31", text: "#F1F1EB", band: "forest",
         promise: "Dua belas modul dari token sampai biaya produksi.", priceIdr: 29000, compareAtIdr: 49000 },
  harness: { label: "Harness", spine: "#B3998A", text: "#294A31", band: "taupe",
         promise: "Sepuluh modul yang membuat agen koding bekerja andal.", priceIdr: 29000, compareAtIdr: 49000 },
  modul: { label: "Industrial Automation", spine: "#E5E0D5", text: "#294A31", band: "paper",
         promise: "Empat modul kendali industri, dari ladder logic sampai Python.", priceIdr: 29000, compareAtIdr: 49000 },
};

export const decks: Deck[] = [ /* the 26 rows from Step 3 */ ];

assertDecks(decks);
```

The four helpers are one-liners: `deckBySlug` = `decks.find`; `decksBySeries` = `decks.filter`; `isDeck` = `deckBySlug(slug) !== undefined`; `deckPrice` = `deckBySlug(slug) ? SERIES[deck.series].priceIdr : null`; `resolveSeries` returns the value when it is one of the three keys, else `"aie"`; `deckSpineLabel` = `${deck.code.replace(/^LCK-/, "")} · ${deck.title.split(":")[0].trim()}`.

`assertDecks` goes in `src/content/assert.ts` beside `assertBooksContent`, throwing the messages the test expects: `duplicate deck slug <slug>`, `duplicate deck code <code>`, `deck <slug> has minutes <n>` when `minutes <= 0`, `deck <slug> has pageCount <n>` when `pageCount <= 0`, and `deck <slug> has unknown series <series>`. `src/content/index.ts` re-exports `decks`, `SERIES`, `deckBySlug`, `decksBySeries`, `isDeck`, `deckPrice`, `resolveSeries`, `deckSpineLabel` and the `Deck`/`DeckSeries` types, matching how it re-exports the books.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/content.test.ts`
Expected: PASS, including the untouched `the shipped books` block.

- [ ] **Step 6: Commit**

```bash
git add src/content/decks.ts src/content/assert.ts src/content/index.ts tests/content.test.ts
git commit -m "content: add the 26-deck catalogue with series price and spine colour"
```

---

### Task 2: The 26 PDFs, committed

**Files:**
- Create: `public/ebooks/<slug>.pdf` (26 files)
- Modify: `.gitignore:54-55`
- Test: `tests/content.test.ts` (one more case in `the shipped decks`)

**Interfaces:**
- Consumes: `decks` from Task 1 (the slug is the filename, by construction).

- [ ] **Step 1: Write the failing test**

```ts
import { existsSync } from "node:fs";
import { join } from "node:path";

it("ships one committed PDF for every deck slug", () => {
  for (const deck of decks) {
    expect(existsSync(join(process.cwd(), "public", "ebooks", `${deck.slug}.pdf`))).toBe(true);
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/content.test.ts -t "committed PDF"`
Expected: FAIL on the first missing file.

- [ ] **Step 3: Copy the files in**

From the extracted zip folder, one command per series (the slug rule drops the `lockin-` prefix and lowercases):

```bash
for f in LOCKIN_*.pdf; do
  slug=$(echo "${f%.pdf}" | tr 'A-Z' 'a-z' | sed -e 's/^lockin-//' -e 's/_/-/g')
  cp "$f" "public/ebooks/$slug.pdf"
done
ls public/ebooks/*.pdf | wc -l   # 29: the three books plus 26 decks
```

- [ ] **Step 4: Un-ignore the deck PDFs**

`.gitignore` currently ends its artefact block with `public/ebooks/*.pdf` (line 54). Keep it, and add the three exceptions underneath so the generated book PDFs stay ignored:

```gitignore
public/ebooks/*.pdf
# the deck PDFs are shipped, not generated: their only source is the author's zip
!public/ebooks/aie-*.pdf
!public/ebooks/he-*.pdf
!public/ebooks/modul-*.pdf
```

- [ ] **Step 5: Run the test, then check what git sees**

Run: `npx vitest run tests/content.test.ts -t "committed PDF"` → PASS.
Run: `git status --short public/ebooks | wc -l` → 26 untracked (not 29: the three book PDFs stay ignored).

- [ ] **Step 6: Commit**

```bash
git add public/ebooks/*.pdf .gitignore tests/content.test.ts
git commit -m "content: ship the 26 deck PDFs, tracked because nothing generates them"
```

---

### Task 3: One `Book` row per deck

**Files:**
- Modify: `prisma/seed.ts` (second loop after the book catalogue loop, ~line 165), `src/lib/validation.ts:171` (`adminBookSchema.bandToken`)
- Test: `tests/payments.test.ts` (new case in `describe("pricing")`)

**Interfaces:**
- Consumes: `decks`, `SERIES` (Task 1).
- Produces: published `Book` rows whose `slug` is a deck slug, at `SERIES[series].priceIdr`.

- [ ] **Step 1: Write the failing test**

In `tests/payments.test.ts`, inside `describe("pricing")`, following the shape of the existing "refuses a free book at the till" case:

```ts
it("sells a deck at its series price, once", async () => {
  const userId = await makeUser(db.prisma);
  await db.prisma.book.create({
    data: {
      slug: "aie-01-llm-dari-dalam", title: "LLM dari Dalam", tier: "beginner",
      levelLabel: "AI Engineering · Deck 01", blurb: "Deck.", promise: "Deck.",
      pageCount: 9, priceIdr: 29000, compareAtIdr: 49000, coverPath: "",
      bandToken: "forest", pdfPath: "/api/ebooks/aie-01-llm-dari-dalam/pdf",
      sortOrder: 101, publishedAt: new Date(),
    },
  });

  const first = await quoteFor(userId, { bookSlug: "aie-01-llm-dari-dalam" });
  expect(first.ok && first.quote.totalIdr).toBe(29000);

  await db.prisma.entitlement.create({
    data: { userId, kind: "book", refId: "aie-01-llm-dari-dalam", grantedAt: new Date() },
  });
  const again = await quoteFor(userId, { bookSlug: "aie-01-llm-dari-dalam" });
  expect(again.ok).toBe(false);
  if (!again.ok) expect(again.reason).toContain("already in your library");
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/payments.test.ts -t "sells a deck"`
Expected: FAIL — the first quote already succeeds today, so the failure will be the second `expect(again.ok)`; a database error means the `bandToken` value is still rejected.

- [ ] **Step 3: Seed the decks**

In `prisma/seed.ts`, import `decks, SERIES` from `../src/content/decks`, then after the existing `for (const book of books)` loop:

```ts
// ---- deck catalogue -----------------------------------------------------
// Decks have no content module: the row is the whole product. `tier` folds the
// cover's "advanced" into "expert" so the column stays inside its documented domain.
for (const [index, deck] of decks.entries()) {
  const series = SERIES[deck.series];
  const row = {
    title: deck.title, tier: deck.level === "advanced" ? "expert" : deck.level,
    levelLabel: `${series.label} · Deck ${String(index + 1).padStart(2, "0")}`,
    blurb: deck.blurb, promise: series.promise, pageCount: deck.pageCount,
    priceIdr: series.priceIdr, compareAtIdr: series.compareAtIdr,
    coverPath: "", bandToken: series.band,
    pdfPath: `/api/ebooks/${deck.slug}/pdf`, publishedAt: new Date(), sortOrder: 100 + index,
  };
  await prisma.book.upsert({ where: { slug: deck.slug }, create: { slug: deck.slug, ...row }, update: row });
}
```

- [ ] **Step 4: Accept the third band token**

`src/lib/validation.ts:171` restricts `bandToken` to `forest | mint | taupe`; add `paper` so the admin edit form still accepts a deck row.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run tests/payments.test.ts`
Expected: PASS.

- [ ] **Step 6: Seed a real database and count**

Run: `npm run db:seed`
Expected: the run logs the book count, which is `prisma.book.count()` at the end of `main()` and now reports **29** (three books plus 26 decks). For the prices, `npm run db:studio` → `Book`, sorted by `sortOrder`: 26 rows of `29000` from `sortOrder` 100 up.

- [ ] **Step 7: Commit**

```bash
git add prisma/seed.ts src/lib/validation.ts tests/payments.test.ts
git commit -m "content: seed one Book row per deck so checkout and entitlements work"
```

---

### Task 4: The gated PDF route answers for a deck

**Files:**
- Modify: `src/app/api/ebooks/[slug]/pdf/route.ts:14-28`

**Interfaces:**
- Consumes: `deckBySlug`, `SERIES`, `canOpen`, `accessFor` — all existing.

- [ ] **Step 1: Extend the resolution**

Replace the `getBook`-only block so a deck slug resolves a price, and anything else still 404s:

```ts
const book = getBook(slug);
const deck = book ? undefined : deckBySlug(slug);
if (!book && !deck) {
  return new Response(JSON.stringify({ error: "book_not_found" }), { status: 404, headers: { "Content-Type": "application/json" } });
}

const session = await currentUser();
const access = await accessFor(session?.user?.id);
const priceIdr = deck ? SERIES[deck.series].priceIdr : bookPrice(book!.slug);
const isAllowed = canOpen(access, { slug, priceIdr });
```

The rest of the handler (the 401/403 decisions and the `public/ebooks/${slug}.pdf` stream with range support) needs no change.

- [ ] **Step 2: Typecheck, lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors.

- [ ] **Step 3: Check the two answers that need no session**

Run: `npm run dev`, then

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/api/ebooks/aie-01-llm-dari-dalam/pdf   # 401
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/api/ebooks/nope/pdf                    # 404
```

Expected: 401, then 404. The 200 (entitled reader) is checked in Task 5, because it needs a session.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/ebooks/\[slug\]/pdf/route.ts
git commit -m "fix(api): price a deck slug in the ebook PDF gate"
```

---

### Task 5: A deck purchase leads to the PDF

**Files:**
- Modify: `src/app/(marketing)/pricing/actions.ts:37-40`, `src/app/(app)/app/upgrade/checkout/[orderId]/page.tsx:120-127`

**Interfaces:**
- Consumes: `isDeck`, `deckBySlug`, `SERIES` (Task 1).

- [ ] **Step 1: Return a deck buyer to the shelf, not to a 404**

In `createCheckout`, the signed-out `next` becomes:

```ts
const deck = parsed.data.bookSlug ? deckBySlug(parsed.data.bookSlug) : undefined;
const next = deck ? `/books?series=${deck.series}` : parsed.data.bookSlug ? `/books/${parsed.data.bookSlug}` : "/pricing";
redirect(`/login?next=${encodeURIComponent(next)}`);
```

- [ ] **Step 2: Point the confirmation at the gate**

In the order confirmation page, next to the existing `Open the library` link, replace the `Start reading` link so a deck opens the PDF and an interactive book keeps its reader:

```tsx
{order.items[0]?.kind === "book" && order.items[0].refId
  ? isDeck(order.items[0].refId)
    ? (
      <>
        <a className="btn btn--quiet" href={`/api/ebooks/${order.items[0].refId}/pdf`} target="_blank" rel="noreferrer">
          Buka PDF
        </a>
        <Link className="btn btn--quiet" href={`/books?series=${deckBySlug(order.items[0].refId)!.series}`}>
          Lihat koleksi
        </Link>
      </>
    )
    : <Link className="btn btn--quiet" href={`/app/books/${order.items[0].refId}`}>Start reading</Link>
  : null}
```

Both pages are server components; `isDeck`/`deckBySlug` are pure and import nothing heavy.

- [ ] **Step 3: Buy a deck with the mock gateway and follow it through**

Run: `npm run dev`, sign in as `student@lockin.test` (password `lockin-student-2026`), open `/books`, pick a deck, `Beli`, pay on the confirmation page with the mock provider.

Expected, in order: the payment settles, the confirmation shows `Buka PDF` and `Lihat koleksi`, `Buka PDF` returns a 200 `application/pdf` (this is the 200 deferred from Task 4), and `Lihat koleksi` lands on `/books?series=…` with that series selected.

- [ ] **Step 4: Check the signed-out path**

Sign out, click `Beli` on a deck, and confirm the login redirect's `next` is `/books?series=<series>` and that after signing in you land on the deck band, not on a 404.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(marketing)/pricing/actions.ts" "src/app/(app)/app/upgrade/checkout/[orderId]/page.tsx"
git commit -m "fix(upgrade): a deck order opens its PDF instead of a missing page"
```

---

### Task 6: The deck band on `/books`

**Files:**
- Create: `src/components/marketing/deck-shelf.tsx`
- Modify: `src/app/(marketing)/books/page.tsx`, `src/app/(marketing)/books/books.css` (only if a class is missing)
- Test: none new; verified in a browser, which is where this lives.

**Interfaces:**
- Consumes: `decks`, `decksBySeries`, `resolveSeries`, `deckSpineLabel`, `SERIES`, `Deck`, `DeckSeries` (Task 1); `Bookshelf`/`BookshelfBook` from `@/components/motion/bookshelf`; `priceLabel` from `@/lib/format`; the checkout action `createCheckout` from `@/app/(marketing)/pricing/actions` and `idleState` from `@/lib/validation`.
- Produces: `DeckShelf({ decks, initialSeries }: { decks: Deck[]; initialSeries: DeckSeries })` — a client component.

- [ ] **Step 1: Read the pattern you are matching**

`src/components/marketing/book-shelf-catalog.tsx` is the house pattern for this surface: `bookshelf-stage-band` section, `shelf-filter-list`/`shelf-filter-btn` tabs, `Bookshelf` + `shelf-ledge`, `bookshelf-quick-strip`/`bookshelf-quick-pill`, and a portalled popup (`book-preview-backdrop`, `book-modal-card`, `book-modal-hero__*`, `book-modal-cta`) with Escape-to-close and background scroll lock. Mirror it; do not invent a second vocabulary.

- [ ] **Step 2: Write `deck-shelf.tsx`**

- State: `series` (from `initialSeries`), `pulledId`, `openId`, `sound` off.
- Tabs: the three series from `SERIES` with `decksBySeries(series).length`, each a `shelf-filter-btn` with `--active` on the selected one; the count line reads `<n> modul`.
- Shelf: `decksBySeries(series).map((deck) => ({ id: deck.slug, title: deckSpineLabel(deck), color: SERIES[deck.series].spine, textColor: SERIES[deck.series].text, thickness: 46 }))`, rendered through `Bookshelf` with `tilt`, inside the right stage column, with the `shelf-ledge` beneath and the `bookshelf-quick-strip` pills (name = spine label, price = `priceLabel(SERIES[series].priceIdr)`).
- Popup: portal + `AnimatePresence`, `role="dialog"` `aria-modal="true"`, heading = `deck.title`, the series label and `deck.code`, the level word as printed on the cover (`deck.level`, sentence-cased), `9 halaman · ${deck.minutes} menit`, the blurb, and the buy form. No tabs inside: there is no syllabus and no quest.
- The buy form is the pattern in `src/components/marketing/price-table.tsx`, which is where a purchase already lives: `const [state, action, pending] = useActionState(createCheckout, idleState)` (both imported, `idleState` from `@/lib/validation`), then `<form action={action}>` with `<input type="hidden" name="bookSlug" value={deck.slug} />` and `<input type="hidden" name="channel" value="qris" />`, and `<button type="submit" disabled={pending} aria-busy={pending} className="book-modal-cta book-modal-cta--primary">Beli · {priceLabel(SERIES[deck.series].priceIdr)}</button>`. Render `state.message` under the button: that is where "already in your library" lands.
- Keyboard: Escape closes, the close button is focusable and labelled `Tutup detail modul`, focus returns to the pill that opened it.

- [ ] **Step 3: Render the band**

`src/app/(marketing)/books/page.tsx` already awaits `searchParams`; add `series` to the prop's type and render below the existing catalogue:

```tsx
<DeckShelf decks={decks} initialSeries={resolveSeries(series)} />
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`, open `/books`, and check:
- three tabs, default `AI Engineering` with 12 spines; each tab switches the row
- `?series=harness` and `?series=nope` both render (the second falls back to AI Engineering)
- the popup opens from a spine and from a pill, closes on Escape, and its primary button reaches the checkout
- no horizontal overflow at 320, 768 and 1280 px, tabs wrap rather than clip, tap targets ≥ 44 px

- [ ] **Step 5: Full check**

Run: `npm run lint && npx tsc --noEmit && npm test`
Expected: all green, including the untouched `the shipped books` block.

- [ ] **Step 6: Commit**

```bash
git add src/components/marketing/deck-shelf.tsx "src/app/(marketing)/books/page.tsx" "src/app/(marketing)/books/books.css"
git commit -m "feat(marketing): add the deck shelf with series tabs to /books"
```

---

## Self-review notes

- Spec coverage: data table (Task 1), committed PDFs (Task 2), seed/price/band token (Task 3), gate (Task 4), checkout return and confirmation (Task 5), shelf band and popup (Task 6). The spec's non-goals (no content modules, no `/app` changes, no private storage) are honoured by having no task for them.
- The 200-on-entitled-PDF check lives in Task 5 by design: the gate cannot be exercised without a session.
- No task introduces a name another task does not use; `deckPrice` is defined and tested in Task 1 and consumed only if the route needs it, `isDeck`/`deckBySlug` are consumed in Tasks 4 and 5, `deckSpineLabel` in Task 6.
