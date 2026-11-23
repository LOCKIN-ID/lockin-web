"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import type { BookContent } from "@/content/types";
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

const TIER_NUMBERS: Record<string, string> = {
  beginner: "TIER 01",
  intermediate: "TIER 02",
  expert: "TIER 03",
};

const RUNTIME_MAP: Record<string, string> = {
  beginner: "Browser HTML Sandbox",
  intermediate: "JS Web Worker Sandbox",
  expert: "Linux BusyBox WASM & Pyodide",
};

export function BookShelfCatalog({ books, initialTier = "all" }: Props) {
  const [selectedTier, setSelectedTier] = useState<string>(initialTier);
  const [activeModalBook, setActiveModalBook] = useState<BookContent | null>(null);
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const triggerRefMap = useRef<Record<string, HTMLButtonElement | null>>({});

  const filteredBooks =
    selectedTier === "all"
      ? books
      : books.filter((b) => b.tier.toLowerCase() === selectedTier.toLowerCase());

  // Close modal and return focus to triggering book button
  const closeModal = useCallback(() => {
    const slug = activeModalBook?.slug;
    setActiveModalBook(null);
    setExpandedChapterId(null);
    if (slug && triggerRefMap.current[slug]) {
      triggerRefMap.current[slug]?.focus();
    }
  }, [activeModalBook]);

  // Handle ESC key and focus trapping inside modal
  useEffect(() => {
    if (!activeModalBook) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    // Lock body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    // Initial focus on close button
    const closeBtn = modalRef.current?.querySelector<HTMLElement>("[data-modal-close]");
    closeBtn?.focus();

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeModalBook, closeModal]);

  return (
    <div className="bookshelf-catalog">
      {/* Letterboxd-Style Navigation & Filter Header */}
      <header className="catalog-header" data-reveal="up">
        <div className="catalog-header__top">
          <div className="catalog-header__brand">
            <span className="catalog-badge">CATALOGUE</span>
            <h1 className="catalog-title">E-Books &amp; Interactive Manuals</h1>
          </div>

          <div className="catalog-header__controls">
            <nav
              className="catalog-filter-tabs"
              role="tablist"
              aria-label="Filter katalog buku berdasarkan tier"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedTier === "all"}
                className={`catalog-tab ${selectedTier === "all" ? "catalog-tab--active" : ""}`}
                onClick={() => setSelectedTier("all")}
              >
                Semua ({books.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedTier === "beginner"}
                className={`catalog-tab ${selectedTier === "beginner" ? "catalog-tab--active" : ""}`}
                onClick={() => setSelectedTier("beginner")}
              >
                Tier 01: Beginner
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedTier === "intermediate"}
                className={`catalog-tab ${selectedTier === "intermediate" ? "catalog-tab--active" : ""}`}
                onClick={() => setSelectedTier("intermediate")}
              >
                Tier 02: Intermediate
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedTier === "expert"}
                className={`catalog-tab ${selectedTier === "expert" ? "catalog-tab--active" : ""}`}
                onClick={() => setSelectedTier("expert")}
              >
                Tier 03: Expert
              </button>
            </nav>
          </div>
        </div>

        {/* Letterboxd-Style Status Count Strip */}
        <div className="catalog-status-strip">
          <p className="catalog-status-strip__text">
            Menampilkan <strong>{filteredBooks.length} seri modul interaktif</strong> · 15-25 halaman padat · in-browser sandbox · quest QR fisik
          </p>
        </div>
      </header>

      {/* 3D Bookshelf Section */}
      <section className="bookshelf-stage" aria-label="Rak Buku Interaktif 3D">
        <div className="bookshelf-stage__header">
          <span className="bookshelf-stage__label">LOCK.IN DEVELOPER SHELF · EDISI 2026</span>
          <span className="bookshelf-stage__hint">Arahkan kursor atau klik buku untuk melihat detail isi &amp; harga</span>
        </div>

        <div className="bookshelf-unit">
          {/* Books Row */}
          <div className="bookshelf-books-row">
            {filteredBooks.map((book) => {
              const coverSrc = COVER_MAP[book.slug] ?? "/ebooks/cover-lockin.png";
              const tierNumber = TIER_NUMBERS[book.slug] ?? "TIER";
              const isFree = (book.priceIdr ?? 0) === 0;
              const priceText = isFree ? "Akses Gratis" : priceLabel(book.priceIdr ?? 0);
              const runtimeName = RUNTIME_MAP[book.slug] ?? "Browser Sandbox";

              return (
                <div key={book.slug} className="bookshelf-book-slot">
                  <button
                    ref={(el) => {
                      triggerRefMap.current[book.slug] = el;
                    }}
                    type="button"
                    className="book-3d-trigger"
                    onClick={() => {
                      setActiveModalBook(book);
                      setExpandedChapterId(book.chapters[0]?.id ?? null);
                    }}
                    aria-haspopup="dialog"
                    aria-label={`Buka detail dan silabus ${book.title}`}
                  >
                    {/* 3D Book Volume Container */}
                    <div className="book-3d">
                      {/* Book Spine (Left 3D Edge) */}
                      <div className="book-3d__spine" aria-hidden="true">
                        <span className="book-3d__spine-text">
                          {tierNumber} · {book.title.replace("LOCK.IN ", "").split(":")[0]}
                        </span>
                        <div className="book-3d__spine-stitches" />
                      </div>

                      {/* Book Cover Face */}
                      <div className="book-3d__cover">
                        <Image
                          src={coverSrc}
                          alt={`${book.title} cover`}
                          width={220}
                          height={312}
                          className="book-3d__cover-img"
                        />
                        {/* Realistic Lighting & Spine Crease */}
                        <div className="book-3d__crease" aria-hidden="true" />
                        <div className="book-3d__sheen" aria-hidden="true" />

                        {/* Top corner format pill */}
                        <div className="book-3d__format-badge">
                          <span>{tierNumber}</span>
                        </div>

                        {/* Hover Title & Detail Overlay (Reveals smoothly on hover & focus) */}
                        <div className="book-3d__hover-overlay">
                          <span className="book-3d__hover-tier">{tierNumber}: {book.levelLabel}</span>
                          <h2 className="book-3d__hover-title">{book.title}</h2>
                          <div className="book-3d__hover-meta">
                            <span className="book-3d__hover-price">{priceText}</span>
                            <span className="book-3d__hover-pages">{book.pageCount} Halaman</span>
                          </div>
                          <span className="book-3d__hover-runtime">{runtimeName}</span>
                          <span className="book-3d__hover-cta">
                            Buka Detail &amp; Silabus
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M5 12h14" />
                              <path d="m12 5 7 7-7 7" />
                            </svg>
                          </span>
                        </div>
                      </div>

                      {/* Right Paper Pages Edge */}
                      <div className="book-3d__pages-edge" aria-hidden="true" />

                      {/* Realistic Contact Shadow on Shelf */}
                      <div className="book-3d__shelf-shadow" aria-hidden="true" />
                    </div>
                  </button>

                  {/* Static Shelf Placard beneath book */}
                  <div className="book-shelf-placard">
                    <span className="book-shelf-placard__tier">{tierNumber}</span>
                    <strong className="book-shelf-placard__title">
                      {book.title.replace("LOCK.IN ", "").split(":")[0]}
                    </strong>
                    <span className="book-shelf-placard__price">{priceText}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Physical 3D Shelf Ledge (Wooden / Obsidian Architectural Ledge) */}
          <div className="shelf-ledge" aria-hidden="true">
            <div className="shelf-ledge__surface" />
            <div className="shelf-ledge__front-lip" />
            <div className="shelf-ledge__shadow" />
          </div>
        </div>
      </section>

      {/* Modal Popup: Detailed Book Inspector */}
      {activeModalBook && (
        <div
          className="book-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          role="presentation"
        >
          <div
            ref={modalRef}
            className="book-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-book-title"
            aria-describedby="modal-book-desc"
          >
            {/* Modal Header */}
            <header className="book-modal__header">
              <div className="book-modal__header-tags">
                <span className="chip chip--tier">
                  {TIER_NUMBERS[activeModalBook.slug] ?? "TIER"}: {activeModalBook.levelLabel}
                </span>
                <span className={`chip ${(activeModalBook.priceIdr ?? 0) === 0 ? "chip--free" : "chip--paid"}`}>
                  {(activeModalBook.priceIdr ?? 0) === 0 ? "Open Edition (Gratis)" : "Lifetime Access"}
                </span>
                <span className="book-modal__runtime-tag">
                  {RUNTIME_MAP[activeModalBook.slug] ?? "Browser Sandbox"}
                </span>
              </div>

              <button
                type="button"
                data-modal-close
                className="book-modal__close-btn"
                onClick={closeModal}
                aria-label="Tutup detail buku"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </header>

            {/* Modal Body: Split 2-Column Catalog View */}
            <div className="book-modal__body">
              {/* Left Column: 3D Showcase & Pricing Card */}
              <div className="book-modal__left-col">
                <div className="book-modal__cover-stage">
                  <div className="book-modal__3d-book">
                    <Image
                      src={COVER_MAP[activeModalBook.slug] ?? "/ebooks/cover-lockin.png"}
                      alt={`${activeModalBook.title} cover`}
                      width={240}
                      height={340}
                      className="book-modal__cover-img"
                    />
                    <div className="book-modal__cover-crease" aria-hidden="true" />
                    <div className="book-modal__cover-sheen" aria-hidden="true" />
                  </div>
                </div>

                {/* Pricing & Access Box */}
                <div className="book-modal__pricing-box">
                  <div className="book-modal__price-row">
                    <span className="book-modal__price-label">Harga Lisensi:</span>
                    <strong className="book-modal__price-value">
                      {(activeModalBook.priceIdr ?? 0) === 0 ? "GRATIS" : priceLabel(activeModalBook.priceIdr ?? 0)}
                    </strong>
                  </div>

                  <p className="book-modal__pricing-desc">
                    {(activeModalBook.priceIdr ?? 0) === 0
                      ? "Akses langsung seluruh materi, 6 bab, kuis interaktif, dan sandbox tanpa kartu kredit."
                      : "Akses seumur hidup termasuk pembaruan edisi berikutnya, kode runnable, dan tantangan repo."}
                  </p>

                  {(activeModalBook.priceIdr ?? 0) > 0 && (
                    <div className="book-modal__bundle-hint">
                      <span className="book-modal__bundle-badge">HEMAT 80%</span>
                      <span>
                        Tersedia juga di <strong>Paket Bundle Seri E-Book</strong> seharga <strong>Rp20.000</strong> untuk seluruh modul.
                      </span>
                    </div>
                  )}

                  <div className="book-modal__actions">
                    <Link
                      href={`/books/${activeModalBook.slug}`}
                      className="btn btn--primary book-modal__btn"
                      onClick={closeModal}
                    >
                      {(activeModalBook.priceIdr ?? 0) === 0 ? "Mulai Baca Gratis" : "Buka Preview & Halaman"}
                    </Link>

                    {(activeModalBook.priceIdr ?? 0) > 0 ? (
                      <Link
                        href="/pricing"
                        className="btn btn--secondary book-modal__btn"
                        onClick={closeModal}
                      >
                        Beli Lisensi / Bundle
                      </Link>
                    ) : (
                      <Link
                        href={`/app/books/${activeModalBook.slug}`}
                        className="btn btn--secondary book-modal__btn"
                        onClick={closeModal}
                      >
                        Buka di App Reader
                      </Link>
                    )}
                  </div>
                </div>

                {/* Key Spec Badges */}
                <div className="book-modal__specs-list">
                  <div className="book-modal__spec-item">
                    <span className="book-modal__spec-pill">{activeModalBook.pageCount} Hal</span>
                    <span>15-25 Halaman Padat, zero theoretical filler</span>
                  </div>
                  <div className="book-modal__spec-item">
                    <span className="book-modal__spec-pill">WASM</span>
                    <span>In-browser sandbox tanpa instalasi lokal</span>
                  </div>
                  <div className="book-modal__spec-item">
                    <span className="book-modal__spec-pill">QR</span>
                    <span>QR chapter fisik ke repositori GitHub</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Detailed Curriculum & Topics */}
              <div className="book-modal__right-col">
                <div className="book-modal__intro">
                  <h2 id="modal-book-title" className="book-modal__title">
                    {activeModalBook.title}
                  </h2>
                  <p id="modal-book-desc" className="book-modal__promise">
                    {activeModalBook.promise}
                  </p>
                </div>

                {/* Quick Metrics Bar */}
                <div className="book-modal__metrics-bar">
                  <div className="book-modal__metric">
                    <span className="book-modal__metric-num">{activeModalBook.chapters.length}</span>
                    <span className="book-modal__metric-label">Bab Materi</span>
                  </div>
                  <div className="book-modal__metric">
                    <span className="book-modal__metric-num">
                      {activeModalBook.chapters.reduce((sum, ch) => sum + ch.minutes, 0)}
                    </span>
                    <span className="book-modal__metric-label">Total Menit</span>
                  </div>
                  <div className="book-modal__metric">
                    <span className="book-modal__metric-num">{activeModalBook.quests.length}</span>
                    <span className="book-modal__metric-label">Quest &amp; Kuis</span>
                  </div>
                  <div className="book-modal__metric">
                    <span className="book-modal__metric-num">
                      {activeModalBook.chapters.reduce((sum, ch) => sum + ch.sections.length, 0)}
                    </span>
                    <span className="book-modal__metric-label">Checkpoint</span>
                  </div>
                </div>

                {/* Table of Contents Accordion */}
                <div className="book-modal__syllabus-section">
                  <div className="book-modal__syllabus-header">
                    <h3 className="book-modal__section-heading">Silabus &amp; Daftar Bab Lengkap</h3>
                    <span className="book-modal__syllabus-count">
                      {activeModalBook.chapters.length} Bab Terstruktur
                    </span>
                  </div>

                  <div className="book-modal__chapters-list">
                    {activeModalBook.chapters.map((ch, idx) => {
                      const isExpanded = expandedChapterId === ch.id;
                      return (
                        <div
                          key={ch.id}
                          className={`book-modal__chapter-card ${isExpanded ? "book-modal__chapter-card--open" : ""}`}
                        >
                          <button
                            type="button"
                            className="book-modal__chapter-header"
                            onClick={() => setExpandedChapterId(isExpanded ? null : ch.id)}
                            aria-expanded={isExpanded}
                          >
                            <span className="book-modal__chapter-index">0{idx + 1}</span>
                            <div className="book-modal__chapter-title-group">
                              <strong className="book-modal__chapter-title">{ch.title}</strong>
                              <span className="book-modal__chapter-time">{ch.minutes} menit baca &amp; lab</span>
                            </div>
                            <svg
                              className={`book-modal__chapter-chevron ${isExpanded ? "book-modal__chapter-chevron--open" : ""}`}
                              width="18"
                              height="18"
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

                          {isExpanded && (
                            <div className="book-modal__chapter-body">
                              <p className="book-modal__chapter-goal">
                                <strong>Target Capaian:</strong> {ch.goal}
                              </p>
                              <div className="book-modal__sections-list">
                                <span className="book-modal__sections-label">Bagian Pembelajaran:</span>
                                <ul>
                                  {ch.sections.map((sec, secIdx) => (
                                    <li key={sec.id}>
                                      <span className="book-modal__sec-num">{idx + 1}.{secIdx + 1}</span>
                                      <span>{sec.title}</span>
                                      <span className="book-modal__sec-time">({sec.minutes}m)</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quests Preview */}
                {activeModalBook.quests.length > 0 && (
                  <div className="book-modal__quests-section">
                    <h3 className="book-modal__section-heading">Tantangan Proyek &amp; Kode QR</h3>
                    <div className="book-modal__quests-grid">
                      {activeModalBook.quests.map((q) => (
                        <div key={q.slug} className="book-modal__quest-item">
                          <span className="book-modal__quest-kind">{q.kind.replace("_", " ")}</span>
                          <strong className="book-modal__quest-title">{q.title}</strong>
                          <span className="book-modal__quest-xp">+{q.xp} XP</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
