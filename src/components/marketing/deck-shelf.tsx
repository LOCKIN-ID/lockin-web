"use client";

import { useActionState, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bookshelf, type BookshelfBook } from "@/components/motion/bookshelf";
import { createCheckout } from "@/app/(marketing)/pricing/actions";
import { idleState } from "@/lib/validation";
import { priceLabel } from "@/lib/format";
import { SERIES, decksBySeries, deckSpineLabel, type Deck, type DeckSeries } from "@/content/decks";

/**
 * The print decks, one series at a time.
 *
 * Same surface as the interactive shelf above it, one idea shorter: a deck has no content
 * module behind it, so there is no syllabus, no quest and no preview page to link to. What
 * is left is the spine, the blurb and the till, which is why the popup carries the checkout
 * form itself instead of sending the reader to `/pricing`.
 */

const SERIES_ORDER = Object.keys(SERIES) as DeckSeries[];

/** The covers print four level words; none of them is a word a reader needs. */
const LEVEL_WORDS: Record<Deck["level"], string> = {
  beginner: "Pemula",
  intermediate: "Menengah",
  advanced: "Lanjutan",
  expert: "Mahir",
};

export function DeckShelf({ initialSeries }: { initialSeries: DeckSeries }) {
  const reduceMotion = useReducedMotion() ?? false;
  const [series, setSeries] = useState<DeckSeries>(initialSeries);
  const [pulledId, setPulledId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [state, action, pending] = useActionState(createCheckout, idleState);

  const visible = useMemo(() => decksBySeries(series), [series]);
  const openDeck = useMemo(() => visible.find((deck) => deck.slug === openId) ?? null, [visible, openId]);
  const meta = SERIES[series];

  const shelfBooks: BookshelfBook[] = useMemo(
    () =>
      visible.map((deck) => ({
        id: deck.slug,
        title: deckSpineLabel(deck),
        color: SERIES[deck.series].spine,
        textColor: SERIES[deck.series].text,
        thickness: 46,
      })),
    [visible],
  );

  const closePopup = useCallback(() => {
    setOpenId(null);
    setPulledId(null);
  }, []);

  const handlePillClick = useCallback(
    (slug: string) => {
      if (pulledId === slug) setOpenId(slug);
      else setPulledId(slug);
    },
    [pulledId],
  );

  const selectSeries = useCallback((next: DeckSeries) => {
    setSeries(next);
    setPulledId(null);
    setOpenId(null);
  }, []);

  // Escape closes; the background holds still while the popup is up, and focus goes back
  // to the pill that opened it, whichever way it was opened.
  useEffect(() => {
    if (!openDeck) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const winWithLenis = window as unknown as {
      __lenis?: { stop?: () => void; start?: () => void };
    };
    winWithLenis.__lenis?.stop?.();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closePopup();
    }

    const opened = openDeck.slug;
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      winWithLenis.__lenis?.start?.();
      window.removeEventListener("keydown", onKeyDown);
      document.querySelector<HTMLElement>(`[data-deck-pill="${opened}"]`)?.focus();
    };
  }, [closePopup, openDeck]);

  const popupNode =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {openDeck ? (
              <motion.div
                key="deck-popup-overlay"
                className="book-preview-backdrop"
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduceMotion ? { duration: 0.05 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) closePopup();
                }}
              >
                <motion.div
                  key={openDeck.slug}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="deck-popup-title"
                  className="book-modal-card"
                  data-lenis-prevent
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.96 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
                  transition={reduceMotion ? { duration: 0.05 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="book-modal-hero" data-lenis-prevent>
                    <div className="book-modal-hero__top">
                      <span className="book-modal-hero__edition">{SERIES[openDeck.series].label}</span>
                      <span className="book-modal-hero__badge is-paid">{openDeck.code}</span>
                    </div>

                    <div className="book-modal-hero__cover-stage">
                      <div
                        style={{
                          width: "168px",
                          aspectRatio: "0.705",
                          display: "grid",
                          placeItems: "center",
                          padding: "var(--space-md)",
                          textAlign: "center",
                          fontWeight: 700,
                          letterSpacing: "0.01em",
                          borderRadius: "var(--radius-card)",
                          background: SERIES[openDeck.series].spine,
                          color: SERIES[openDeck.series].text,
                          boxShadow: "var(--shadow-raised)",
                        }}
                      >
                        {deckSpineLabel(openDeck)}
                      </div>
                    </div>

                    <div className="book-modal-hero__specs">
                      <div className="book-modal-hero__spec">
                        <strong>{openDeck.pageCount}</strong>
                        <span>Halaman</span>
                      </div>
                      <div className="book-modal-hero__spec">
                        <strong>{openDeck.minutes}m</strong>
                        <span>Waktu Baca</span>
                      </div>
                      <div className="book-modal-hero__spec">
                        <strong>{LEVEL_WORDS[openDeck.level]}</strong>
                        <span>Level</span>
                      </div>
                    </div>

                    <div className="book-modal-hero__checkout">
                      <div className="book-modal-hero__price-row">
                        <span className="book-modal-hero__price-label">Akses Modul</span>
                        <strong className="book-modal-hero__price-val">
                          {priceLabel(SERIES[openDeck.series].priceIdr)}
                        </strong>
                      </div>

                      <div className="book-modal-hero__actions">
                        <form action={action} style={{ width: "100%" }}>
                          <input type="hidden" name="bookSlug" value={openDeck.slug} />
                          <input type="hidden" name="channel" value="qris" />
                          <button
                            type="submit"
                            disabled={pending}
                            aria-busy={pending}
                            className="book-modal-cta book-modal-cta--primary"
                          >
                            {`Beli · ${priceLabel(SERIES[openDeck.series].priceIdr)}`}
                          </button>
                        </form>
                        {state.message ? (
                          <p
                            role="status"
                            style={{
                              marginTop: "var(--space-xs)",
                              color: "var(--color-muted)",
                              fontSize: "var(--text-sm)",
                            }}
                          >
                            {state.message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="book-modal-content">
                    <header className="book-modal-content__head">
                      <div className="book-modal-content__title-wrap">
                        <span className="book-modal-content__runtime">{openDeck.code}</span>
                        <h2 id="deck-popup-title" className="book-modal-content__title">
                          {openDeck.title}
                        </h2>
                        <p className="book-modal-content__promise">{openDeck.blurb}</p>
                      </div>

                      <button
                        type="button"
                        autoFocus
                        className="book-modal-close"
                        onClick={closePopup}
                        aria-label="Tutup detail modul"
                        title="Tutup (Esc)"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 6 6 18" />
                          <path d="m6 6 12 12" />
                        </svg>
                      </button>
                    </header>

                    <div className="book-modal-content__scroll" data-lenis-prevent>
                      <p className="book-modal-content__promise">{SERIES[openDeck.series].promise}</p>
                      <p
                        style={{
                          marginTop: "var(--space-sm)",
                          color: "var(--color-muted)",
                          fontSize: "var(--text-sm)",
                        }}
                      >
                        {`${openDeck.pageCount} halaman · ${openDeck.minutes} menit · Level ${LEVEL_WORDS[openDeck.level]}`}
                      </p>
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
    <section className="bookshelf-stage-band" aria-label="Koleksi deck cetak">
      <div className="container">
        <div className="bookshelf-stage-layout">
          <aside className="shelf-filter-panel" aria-label="Filter seri deck">
            <div className="shelf-filter-panel__head">
              <h2 className="shelf-filter-panel__title">Koleksi Deck</h2>
              <span className="shelf-filter-panel__count">{visible.length} modul</span>
            </div>

            <div className="shelf-filter-list" role="tablist" aria-label="Filter seri deck">
              {SERIES_ORDER.map((key) => {
                const isActive = key === series;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`shelf-filter-btn ${isActive ? "shelf-filter-btn--active" : ""}`}
                    onClick={() => selectSeries(key)}
                  >
                    <span className="shelf-filter-btn__title">{SERIES[key].label}</span>
                    <span className="shelf-filter-btn__sub">
                      {decksBySeries(key).length} modul · {priceLabel(SERIES[key].priceIdr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="shelf-stage-main">
            <div className="bookshelf-stage__header">
              <span className="bookshelf-stage__label">
                DECK CETAK LOCK.IN · {meta.label.toUpperCase()}
              </span>
              <span className="bookshelf-stage__hint">
                {pulledId
                  ? "Klik deck lagi (2x) untuk membuka detail"
                  : "Klik 1x untuk menarik deck · Klik 2x untuk detail"}
              </span>
            </div>

            <div className="bookshelf-beui-wrap">
              <Bookshelf
                books={shelfBooks}
                value={pulledId}
                onValueChange={setPulledId}
                onOpenBookClick={setOpenId}
                height={324}
                coverRatio={0.705}
                gap={14}
                openGap={26}
                tilt={true}
                labels={{ label: "Rak deck LOCK.IN", book: "{title}", bookWithAuthor: "{title}" }}
                className="mx-auto"
              />

              <div className="shelf-ledge" aria-hidden="true">
                <div className="shelf-ledge__surface" />
                <div className="shelf-ledge__front-lip" />
                <div className="shelf-ledge__shadow" />
              </div>
            </div>

            <div className="bookshelf-quick-strip" role="group" aria-label="Pilih dan buka detail deck">
              {visible.map((deck) => {
                const isPulled = pulledId === deck.slug;
                return (
                  <button
                    key={deck.slug}
                    type="button"
                    data-deck-pill={deck.slug}
                    aria-pressed={isPulled}
                    onClick={() => handlePillClick(deck.slug)}
                    className={`bookshelf-quick-pill ${isPulled ? "bookshelf-quick-pill--active" : ""}`}
                  >
                    <span className="bookshelf-quick-pill__name">{deckSpineLabel(deck)}</span>
                    <span className="bookshelf-quick-pill__price">
                      {isPulled ? "Buka Detail ->" : priceLabel(SERIES[deck.series].priceIdr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {popupNode}
    </section>
  );
}
