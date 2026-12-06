"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { BookContent } from "@/content/types";
import { Bookshelf, type BookshelfBook } from "@/components/motion/bookshelf";
import { TornPaperEdge } from "@/components/brand/torn-paper";
import { priceLabel } from "@/lib/format";

interface Props {
  books: BookContent[];
  initialTier?: string;
}

const COVER_MAP: Record<string, string> = {
  beginner: "/ebooks/cover-beginner.png",
  intermediate: "/ebooks/cover-intermediate.png",
  expert: "/ebooks/cover-expert.png",
};

const SHORT_TITLES: Record<string, string> = {
  beginner: "Beginner: Web",
  intermediate: "Intermediate: JS",
  expert: "Expert: Python",
};

const FILTER_SUBTITLES: Record<string, string> = {
  beginner: "HTML & CSS · Gratis",
  intermediate: "JavaScript Interaktif",
  expert: "Python & Linux Shell",
};

const RUNTIME_MAP: Record<string, string> = {
  beginner: "Browser HTML Sandbox",
  intermediate: "JS Web Worker Sandbox",
  expert: "Linux BusyBox WASM & Pyodide",
};

const SPINE_STYLES: Record<string, { color: string; textColor: string; thickness: number }> = {
  beginner: { color: "#2D6342", textColor: "#FAFAF9", thickness: 50 },
  intermediate: { color: "#B3998A", textColor: "#1C241E", thickness: 54 },
  expert: { color: "#E5E0D5", textColor: "#1C241E", thickness: 58 },
};

const FILTER_DISPLAY_NAMES: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  expert: "Expert",
};

type PopupTab = "syllabus" | "quests";

export function BookShelfCatalog({ books, initialTier = "all" }: Props) {
  const reduceMotion = useReducedMotion() ?? false;
  const validInitialSlug = books.some((b) => b.slug === initialTier) ? initialTier : "all";

  const [selectedFilter, setSelectedFilter] = useState<string>(validInitialSlug);
  const [pulledBookId, setPulledBookId] = useState<string | null>(null);
  const [popupBookId, setPopupBookId] = useState<string | null>(null);
  const [popupTab, setPopupTab] = useState<PopupTab>("syllabus");
  const [sound, setSound] = useState(false);
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

  const visibleBooks = useMemo(() => {
    if (selectedFilter === "all") return books;
    return books.filter((b) => b.slug === selectedFilter);
  }, [books, selectedFilter]);

  const shelfBooks: BookshelfBook[] = useMemo(
    () =>
      visibleBooks.map((book) => {
        const style = SPINE_STYLES[book.slug] ?? {
          color: "#2D6342",
          textColor: "#FAFAF9",
          thickness: 52,
        };
        return {
          id: book.slug,
          title: SHORT_TITLES[book.slug] ?? book.levelLabel,
          color: style.color,
          textColor: style.textColor,
          coverImage: COVER_MAP[book.slug] ?? "/ebooks/cover-lockin.png",
          thickness: style.thickness,
        };
      }),
    [visibleBooks],
  );

  const popupBook = useMemo(
    () => books.find((b) => b.slug === popupBookId) ?? null,
    [books, popupBookId],
  );

  const openBookPopup = useCallback(
    (bookId: string) => {
      const found = books.find((b) => b.slug === bookId);
      setExpandedChapterId(found?.chapters[0]?.id ?? null);
      setPopupTab("syllabus");
      setPulledBookId(bookId);
      setPopupBookId(bookId);
    },
    [books],
  );

  const closeBookPopup = useCallback(() => {
    setPopupBookId(null);
    setPulledBookId(null);
  }, []);

  const handleShelfValueChange = useCallback((nextId: string | null) => {
    setPulledBookId(nextId);
  }, []);

  const handleQuickPillClick = useCallback(
    (bookId: string) => {
      if (pulledBookId === bookId) {
        openBookPopup(bookId);
      } else {
        setPulledBookId(bookId);
      }
    },
    [openBookPopup, pulledBookId],
  );

  const handleFilterSelect = (filterSlug: string) => {
    setSelectedFilter(filterSlug);
    if (pulledBookId && filterSlug !== "all" && pulledBookId !== filterSlug) {
      setPulledBookId(null);
    }
    if (popupBookId && filterSlug !== "all" && popupBookId !== filterSlug) {
      setPopupBookId(null);
    }
  };

  // Close popup on Escape, lock background scroll & pause global Lenis so nested modal scrolls freely
  useEffect(() => {
    if (!popupBook) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const winWithLenis = window as unknown as {
      __lenis?: { stop?: () => void; start?: () => void };
    };
    winWithLenis.__lenis?.stop?.();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeBookPopup();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      winWithLenis.__lenis?.start?.();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeBookPopup, popupBook]);

  const popupNode =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {popupBook ? (
              <motion.div
                key="book-preview-overlay"
                className="book-preview-backdrop"
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduceMotion ? { duration: 0.05 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    closeBookPopup();
                  }
                }}
              >
                <motion.div
                  key={popupBook.slug}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="book-preview-title"
                  className="book-modal-card"
                  data-lenis-prevent
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.96 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
                  transition={reduceMotion ? { duration: 0.05 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Left Visual Hero Showcase Column (21st.dev Cover-Hero Modal Pattern) */}
                  <div className="book-modal-hero" data-lenis-prevent>
                    <div className="book-modal-hero__top">
                      <span className="book-modal-hero__edition">
                        {FILTER_DISPLAY_NAMES[popupBook.slug] ?? popupBook.levelLabel}
                      </span>
                      <span
                        className={`book-modal-hero__badge ${
                          (popupBook.priceIdr ?? 0) === 0 ? "is-free" : "is-paid"
                        }`}
                      >
                        {(popupBook.priceIdr ?? 0) === 0 ? "Gratis" : "Lifetime Access"}
                      </span>
                    </div>

                    <div className="book-modal-hero__cover-stage">
                      <div className="book-modal-hero__cover-frame">
                        <Image
                          src={COVER_MAP[popupBook.slug] ?? "/ebooks/cover-lockin.png"}
                          alt={popupBook.title}
                          width={184}
                          height={260}
                          className="book-modal-hero__cover-img"
                        />
                      </div>
                    </div>

                    <div className="book-modal-hero__specs">
                      <div className="book-modal-hero__spec">
                        <strong>{popupBook.pageCount}</strong>
                        <span>Halaman</span>
                      </div>
                      <div className="book-modal-hero__spec">
                        <strong>{popupBook.chapters.reduce((s, c) => s + c.minutes, 0)}m</strong>
                        <span>Waktu Baca</span>
                      </div>
                      <div className="book-modal-hero__spec">
                        <strong>{popupBook.quests.length}</strong>
                        <span>Quest QR</span>
                      </div>
                    </div>

                    <div className="book-modal-hero__checkout">
                      <div className="book-modal-hero__price-row">
                        <span className="book-modal-hero__price-label">Akses Edisi</span>
                        <strong className="book-modal-hero__price-val">
                          {(popupBook.priceIdr ?? 0) === 0
                            ? "GRATIS"
                            : priceLabel(popupBook.priceIdr ?? 0)}
                        </strong>
                      </div>

                      <div className="book-modal-hero__actions">
                        <Link
                          href={`/books/${popupBook.slug}`}
                          className="book-modal-cta book-modal-cta--primary"
                        >
                          {(popupBook.priceIdr ?? 0) === 0
                            ? "Mulai Baca Gratis"
                            : "Buka Preview & Halaman"}
                        </Link>
                        {(popupBook.priceIdr ?? 0) > 0 ? (
                          <Link
                            href="/pricing"
                            className="book-modal-cta book-modal-cta--ghost"
                          >
                            Beli Lisensi / Bundle Rp20rb
                          </Link>
                        ) : (
                          <Link
                            href={`/app/books/${popupBook.slug}`}
                            className="book-modal-cta book-modal-cta--ghost"
                          >
                            Buka di App Reader
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Structured Tabbed Curriculum Column */}
                  <div className="book-modal-content">
                    <header className="book-modal-content__head">
                      <div className="book-modal-content__title-wrap">
                        <span className="book-modal-content__runtime">
                          {RUNTIME_MAP[popupBook.slug] ?? "In-Browser Sandbox"}
                        </span>
                        <h2 id="book-preview-title" className="book-modal-content__title">
                          {popupBook.title}
                        </h2>
                        <p className="book-modal-content__promise">{popupBook.promise}</p>
                      </div>

                      <button
                        type="button"
                        className="book-modal-close"
                        onClick={closeBookPopup}
                        aria-label="Tutup popup detail buku"
                        title="Tutup (Esc)"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M18 6 6 18" />
                          <path d="m6 6 12 12" />
                        </svg>
                      </button>
                    </header>

                    {/* 21st.dev Clean Segmented Content Tabs */}
                    <div className="book-modal-tabs" role="tablist" aria-label="Detail isi buku">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={popupTab === "syllabus"}
                        className={`book-modal-tab ${popupTab === "syllabus" ? "is-active" : ""}`}
                        onClick={() => setPopupTab("syllabus")}
                      >
                        Silabus ({popupBook.chapters.length} Bab)
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={popupTab === "quests"}
                        className={`book-modal-tab ${popupTab === "quests" ? "is-active" : ""}`}
                        onClick={() => setPopupTab("quests")}
                      >
                        Quest QR &amp; Lab ({popupBook.quests.length})
                      </button>
                    </div>

                    <div className="book-modal-content__scroll" data-lenis-prevent>
                      {popupTab === "syllabus" ? (
                        <div className="book-modal-chapters">
                          {popupBook.chapters.map((ch, idx) => {
                            const isExpanded = expandedChapterId === ch.id;
                            return (
                              <div
                                key={ch.id}
                                className={`book-modal-chapter ${isExpanded ? "is-open" : ""}`}
                              >
                                <button
                                  type="button"
                                  className="book-modal-chapter__trigger"
                                  onClick={() => setExpandedChapterId(isExpanded ? null : ch.id)}
                                  aria-expanded={isExpanded}
                                >
                                  <span className="book-modal-chapter__num">0{idx + 1}</span>
                                  <span className="book-modal-chapter__info">
                                    <strong>{ch.title}</strong>
                                    <small>{ch.minutes} menit · {ch.sections.length} bagian</small>
                                  </span>
                                  <svg
                                    className={`book-modal-chapter__chev ${isExpanded ? "is-open" : ""}`}
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="m6 9 6 6 6-6" />
                                  </svg>
                                </button>

                                {isExpanded ? (
                                  <div className="book-modal-chapter__body">
                                    <p className="book-modal-chapter__goal">
                                      <strong>Tujuan:</strong> {ch.goal}
                                    </p>
                                    <ul className="book-modal-chapter__sections">
                                      {ch.sections.map((sec, secIdx) => (
                                        <li key={sec.id}>
                                          <span>{idx + 1}.{secIdx + 1}</span>
                                          <span>{sec.title}</span>
                                          <small>{sec.minutes}m</small>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="book-modal-quests">
                          <div className="book-modal-sandbox-note">
                            <strong>Lingkungan Praktik Bawaan:</strong>{" "}
                            <span>{RUNTIME_MAP[popupBook.slug] ?? "Browser Sandbox"}</span>
                          </div>

                          {popupBook.quests.length > 0 ? (
                            <div className="book-modal-quest-grid">
                              {popupBook.quests.map((q) => (
                                <article key={q.slug} className="book-modal-quest-card">
                                  <div className="book-modal-quest-card__top">
                                    <span className="book-modal-quest-card__kind">
                                      {q.kind.replace("_", " ")}
                                    </span>
                                    <span className="book-modal-quest-card__xp">+{q.xp} XP</span>
                                  </div>
                                  <h3 className="book-modal-quest-card__title">{q.title}</h3>
                                </article>
                              ))}
                            </div>
                          ) : (
                            <p className="book-modal-empty-quests">
                              Semua latihan kode tersedia langsung di dalam reader bab.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div className="bookshelf-catalog">
      {/* Clean Editorial Top Header */}
      <section className="books-header-band">
        <div className="container">
          <header className="catalog-hero-simple" data-reveal="up">
            <h1 className="catalog-title">
              E-Books &amp; <span className="highlight-mint">Interactive Manuals</span>
            </h1>
            <p className="catalog-subtitle">
              Buku saku developer 15-25 halaman dengan sandbox kode langsung di browser dan tantangan QR fisik untuk membangun pemahaman yang benar-benar menempel.
            </p>
          </header>
        </div>
      </section>

      {/* Torn paper transition: Paper Header -> Dark Bookshelf Stage */}
      <TornPaperEdge variant="paper-to-dark" index={0} />

      {/* Full-bleed Dark Forest Stage: Left Filter Panel + Right 3D Bookshelf */}
      <section className="bookshelf-stage-band" aria-label="Rak Buku Interaktif 3D">
        <div className="container">
          <div className="bookshelf-stage-layout">
            {/* Left Filter Sidebar */}
            <aside className="shelf-filter-panel" aria-label="Filter seri buku">
              <div className="shelf-filter-panel__head">
                <h2 className="shelf-filter-panel__title">Filter Seri</h2>
                <span className="shelf-filter-panel__count">{visibleBooks.length} buku</span>
              </div>

              <div className="shelf-filter-list" role="tablist" aria-label="Filter level buku">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedFilter === "all"}
                  className={`shelf-filter-btn ${selectedFilter === "all" ? "shelf-filter-btn--active" : ""}`}
                  onClick={() => handleFilterSelect("all")}
                >
                  <span className="shelf-filter-btn__title">Semua Seri</span>
                  <span className="shelf-filter-btn__sub">{books.length} seri lengkap</span>
                </button>

                {books.map((book) => {
                  const isActive = selectedFilter === book.slug;
                  return (
                    <button
                      key={book.slug}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`shelf-filter-btn ${isActive ? "shelf-filter-btn--active" : ""}`}
                      onClick={() => handleFilterSelect(book.slug)}
                    >
                      <span className="shelf-filter-btn__title">
                        {FILTER_DISPLAY_NAMES[book.slug] ?? book.levelLabel}
                      </span>
                      <span className="shelf-filter-btn__sub">
                        {FILTER_SUBTITLES[book.slug] ?? book.levelLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="shelf-filter-panel__foot">
                <button
                  type="button"
                  aria-pressed={sound}
                  onClick={() => setSound((s) => !s)}
                  className={`bookshelf-sound-btn ${sound ? "bookshelf-sound-btn--on" : ""}`}
                >
                  <span>{sound ? "Suara Rak: Aktif" : "Suara Rak: Mati"}</span>
                </button>
              </div>
            </aside>

            {/* Right Bookshelf Stage */}
            <div className="shelf-stage-main">
              <div className="bookshelf-stage__header">
                <span className="bookshelf-stage__label">LOCK.IN DEVELOPER SHELF · EDISI 2026</span>
                <span className="bookshelf-stage__hint">
                  {pulledBookId
                    ? "Klik sampul buku lagi (2x) untuk membuka detail popup"
                    : "Klik 1x untuk menarik buku · Klik 2x untuk detail"}
                </span>
              </div>

              <div className="bookshelf-beui-wrap">
                <Bookshelf
                  books={shelfBooks}
                  value={pulledBookId}
                  onValueChange={handleShelfValueChange}
                  onOpenBookClick={openBookPopup}
                  height={324}
                  coverRatio={0.705}
                  gap={14}
                  openGap={26}
                  tilt={true}
                  sound={sound}
                  labels={{
                    label: "Rak Buku Interaktif LOCK.IN",
                    book: "{title}",
                    bookWithAuthor: "{title}",
                  }}
                  className="mx-auto"
                />

                {/* Architectural Shelf Ledge beneath the spines */}
                <div className="shelf-ledge" aria-hidden="true">
                  <div className="shelf-ledge__surface" />
                  <div className="shelf-ledge__front-lip" />
                  <div className="shelf-ledge__shadow" />
                </div>
              </div>

              {/* Quick Shelf Selector Pills (1st click pulls out, 2nd click opens detail popup) */}
              <div className="bookshelf-quick-strip" role="group" aria-label="Pilih dan buka detail buku">
                {visibleBooks.map((book) => {
                  const isPulled = pulledBookId === book.slug;
                  const isFree = (book.priceIdr ?? 0) === 0;
                  return (
                    <button
                      key={book.slug}
                      type="button"
                      aria-pressed={isPulled}
                      onClick={() => handleQuickPillClick(book.slug)}
                      className={`bookshelf-quick-pill ${isPulled ? "bookshelf-quick-pill--active" : ""}`}
                    >
                      <span className="bookshelf-quick-pill__name">
                        {SHORT_TITLES[book.slug] ?? book.levelLabel}
                      </span>
                      <span className="bookshelf-quick-pill__price">
                        {isPulled ? "Buka Detail ->" : isFree ? "Gratis" : priceLabel(book.priceIdr ?? 0)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Torn paper transition: Dark Bookshelf Stage -> Subtle Paper Margin before Footer Edge */}
      <TornPaperEdge variant="dark-to-paper" index={1} />

      {/* Portaled Dimmed Modal Dialog so Header (Masthead) is also Dimmed */}
      {popupNode}
    </div>
  );
}
