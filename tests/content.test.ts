import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { assertBookContent } from "../src/content/assert";
import { printPageCount } from "../src/content/define";
import { books, getBook } from "../src/content";
import { assertDecks, decks, deckBySlug, deckPrice, deckSpineLabel, resolveSeries, SERIES } from "../src/content/decks";
import { deckBookRow } from "../prisma/deck-rows";
import { adminBookSchema } from "../src/lib/validation";
import type { Block, BookContent, BookDraft, ChapterDraft, QuestKind } from "../src/content/types";
import { defineBook } from "../src/content/define";

/**
 * A book that satisfies every rule, so each case below can break exactly one
 * thing and prove the validator names it.
 */
function makeChapter(number: number, minutes: number): ChapterDraft {
  const sectionMinutes = Math.round(minutes / 3);
  return {
    id: `ch-${number}`,
    title: `Chapter ${number}`,
    minutes,
    goal: `After this you can do thing ${number}.`,
    sections: [1, 2, 3].map((n) => ({
      id: `ch-${number}-s${n}`,
      title: `Section ${number}.${n}`,
      minutes: sectionMinutes,
      body: [
        { kind: "text", md: "Some prose with `code` in it." },
        { kind: "keyword", term: "markup" },
        { kind: "code", lang: "html", code: "<p>hi</p>", runnable: true },
      ] as Block[],
    })),
    checkpoint: {
      id: `ch-${number}-check`,
      title: `Check ${number}`,
      passRatio: 0.7,
      xp: 25,
      items: [1, 2, 3].map((n) => ({
        id: `ch-${number}-q${n}`,
        prompt: `Question ${n}?`,
        options: ["right", "wrong"],
        answerIndex: 0,
        explanation: "Because the first one is right.",
        hint: "Look at the first option again.",
      })),
    },
  };
}

function makeDraft(minutes: number[] = [30, 30, 30, 30, 20, 20]): BookDraft {
  const kinds: QuestKind[] = ["quiz", "repo", "bank_soal"];
  return {
    slug: "test-book",
    title: "Test Book",
    tier: "beginner",
    levelLabel: "Start here",
    promise: "You can build the thing.",
    chapters: minutes.map((value, index) => makeChapter(index + 1, value)),
    cheatsheets: [{ term: "markup", meaning: "Text with tags in it." }],
    roadmap: [
      { id: "node-a", title: "First", tier: "beginner", requires: [], teaches: ["markup"], bookSlug: "test-book", chapterId: "ch-1" },
      { id: "node-b", title: "Second", tier: "beginner", requires: ["node-a"], teaches: ["style"], bookSlug: "test-book", chapterId: "ch-2" },
    ],
    quests: kinds.map((kind, index) => ({
      slug: `quest-${kind.replace(/_/g, "-")}`,
      code: `ABC12${index}`,
      title: `Quest ${kind}`,
      kind,
      xp: 10,
      chapterId: "ch-1",
    })),
  };
}

function makeBook(minutes?: number[]): BookContent {
  return defineBook(makeDraft(minutes));
}

function bodyOf(book: BookContent): Block[] {
  return book.chapters[0].sections[0].body;
}

describe("assertBookContent", () => {
  it("accepts a book that breaks nothing", () => {
    const book = makeBook();
    expect(book.pageCount).toBe(20);
    expect(() => assertBookContent(book)).not.toThrow();
  });

  it("names a duplicated section id", () => {
    const book = makeBook();
    book.chapters[1].sections[0].id = book.chapters[0].sections[0].id;
    expect(() => assertBookContent(book)).toThrow(/duplicate section id "ch-1-s1"/);
  });

  it("names a quest slug a quest gate points at but the book does not hold", () => {
    const book = makeBook();
    bodyOf(book).push({ kind: "questGate", questSlug: "missing-quest" });
    expect(() => assertBookContent(book)).toThrow(/points at quest "missing-quest"/);
  });

  it("names a keyword with no cheatsheet entry", () => {
    const book = makeBook();
    bodyOf(book).push({ kind: "keyword", term: "closure" });
    expect(() => assertBookContent(book)).toThrow(/keyword "closure", which has no cheatsheet entry/);
  });

  it("rejects a pagination of thirty print pages", () => {
    const book = makeBook([45, 45, 40, 40, 40, 40]);
    expect(book.pageCount).toBe(30);
    expect(() => assertBookContent(book)).toThrow(/pageCount 30 is outside 15 to 25/);
  });

  it("names a code block past the twenty-line limit", () => {
    const book = makeBook();
    bodyOf(book).push({
      kind: "code",
      lang: "js",
      code: Array.from({ length: 21 }, (_, line) => `line ${line}`).join("\n"),
      runnable: true,
    });
    expect(() => assertBookContent(book)).toThrow(/section "ch-1-s1" has a code block of 21 lines/);
  });

  it("rejects a roadmap whose nodes require each other in a cycle", () => {
    const book = makeBook();
    book.roadmap[0].requires = ["node-b"];
    expect(() => assertBookContent(book)).toThrow(/roadmap cycle: node-a -> node-b -> node-a/);
  });

  it("checks the chapter order against the page numbers, not the numbers alone", () => {
    const book = makeBook();
    book.chapters[2].pdfPage = 4;
    expect(() => assertBookContent(book)).toThrow(/chapter "ch-3" says print page 4, its place in the order is 10/);
  });
});

describe("the shipped books", () => {
  it("holds the three tiers, once each, with a printable length", () => {
    expect(books.map((book) => book.slug)).toEqual(["beginner", "intermediate", "expert"]);
    expect(new Set(books.map((book) => book.tier)).size).toBe(3);
    for (const book of books) {
      expect(printPageCount(book)).toBe(book.pageCount);
      expect(book.pageCount).toBeGreaterThanOrEqual(18);
      expect(book.pageCount).toBeLessThanOrEqual(22);
      expect(book.chapters).toHaveLength(6);
    }
  });

  it("carries at least thirty checkpoint items across the set", () => {
    const items = books.flatMap((book) => book.chapters.flatMap((chapter) => chapter.checkpoint.items));
    expect(items.length).toBeGreaterThanOrEqual(30);
    for (const item of items) {
      expect(item.hint.length).toBeGreaterThan(0);
      expect(item.explanation.length).toBeGreaterThan(0);
    }
  });

  it("keeps every code block inside the twenty-line limit and labelled", () => {
    for (const book of books) {
      for (const chapter of book.chapters) {
        for (const section of chapter.sections) {
          for (const block of section.body) {
            if (block.kind !== "code") continue;
            expect(block.code.replace(/\n+$/, "").split("\n").length).toBeLessThanOrEqual(20);
            if (!block.runnable) expect(block.caption).toBeTruthy();
          }
        }
      }
    }
  });

  it("resolves a book by slug and nothing else", () => {
    expect(getBook("expert")?.tier).toBe("expert");
    expect(getBook("nope")).toBeUndefined();
  });
});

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

  it("ships one committed PDF for every deck slug", () => {
    for (const deck of decks) {
      expect(existsSync(join(process.cwd(), "public", "ebooks", `${deck.slug}.pdf`))).toBe(true);
    }
  });

  it("ships a row the till can sell, for every deck in the table", () => {
    const first = decks[0];
    const row = deckBookRow(first, 0);
    expect(row.priceIdr).toBe(SERIES[first.series].priceIdr);
    expect(row.compareAtIdr).toBe(SERIES[first.series].compareAtIdr);
    expect(row.bandToken).toBe(SERIES[first.series].band);
    expect(row.pdfPath).toBe(`/api/ebooks/${first.slug}/pdf`);
    expect(row.coverPath).toBe("");
    expect(row.publishedAt).toBeInstanceOf(Date);
    expect(row.sortOrder).toBe(100);
    expect(row.levelLabel).toBe("AI Engineering · Deck 01");
    expect(deckBookRow(deckBySlug("he-01-kenapa-agen-gagal-dan-harness")!, 12).levelLabel).toBe("Harness · Deck 01");
    expect(new Set(decks.map((deck, index) => deckBookRow(deck, index).sortOrder)).size).toBe(26);
    // The cover's fourth level word has no column of its own; it folds into `expert`.
    expect(deckBookRow(deckBySlug("modul-03-interlock-fsm-safety")!, 25).tier).toBe("expert");
    expect(decks.filter((deck) => deckBookRow(deck, 0).bandToken === "paper")).toHaveLength(4);
  });

  it("accepts a deck's paper band in the admin book form", () => {
    const parsed = adminBookSchema.safeParse({
      slug: "modul-01-openplc-v2",
      priceIdr: 29000,
      bandToken: "paper",
      published: true,
    });
    expect(parsed.success).toBe(true);
  });
});
