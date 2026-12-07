import Link from "next/link";
import type { CSSProperties } from "react";

import { SERIES, deckSpineLabel, type Deck } from "@/content/decks";

/**
 * A bought print deck on the library shelf.
 *
 * The plate is the book plate's recipe with the one thing a deck cannot have: jacket
 * artwork. A deck is typeset from its own title and its series' two colours, exactly as the
 * spine on the catalogue shelf is, and the action opens the PDF the purchase paid for.
 */
export interface DeckPlateProps {
  deck: Deck;
}

export function DeckPlate({ deck }: DeckPlateProps) {
  const series = SERIES[deck.series];
  const pdfHref = `/api/ebooks/${deck.slug}/pdf`;

  return (
    <article className="bookplate bookplate--deck">
      <Link
        href={pdfHref}
        target="_blank"
        rel="noreferrer"
        className="bookplate__cover"
        style={{ background: series.spine }}
        aria-label={`Buka PDF ${deck.title}`}
      >
        <span className="bookplate__cover-spine" style={{ color: series.text } as CSSProperties}>
          {deckSpineLabel(deck)}
        </span>
      </Link>

      <div className="bookplate__body">
        <span
          className="bookplate__tier"
          style={{ "--bookplate-mark": series.spine } as CSSProperties}
        >
          {series.label}
        </span>
        <span className="bookplate__title">{deck.title}</span>
        <span className="bookplate__meta">
          {deck.pageCount} halaman · {deck.minutes} menit
        </span>
      </div>

      <div className="bookplate__foot">
        <Link href={`/books?series=${deck.series}`} className="text-link">
          Lihat seri
        </Link>
        <Link href={pdfHref} target="_blank" rel="noreferrer" className="btn btn--quiet btn--sm">
          Buka PDF
        </Link>
      </div>
    </article>
  );
}
