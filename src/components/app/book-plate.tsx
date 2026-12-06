import Image from "next/image";
import Link from "next/link";

import type { BookContent } from "@/content/types";
import { priceLabel } from "@/lib/format";

/** Covers are declared per surface, as the catalogue, the book page and the PDF do. */
const COVER_MAP: Record<string, string> = {
  beginner: "/ebooks/cover-beginner.png",
  intermediate: "/ebooks/cover-intermediate.png",
  expert: "/ebooks/cover-expert.png",
};
const FALLBACK_COVER = "/ebooks/cover-lockin.png";

export interface BookPlateProps {
  book: BookContent;
  /** Where the action goes: the reader for an open book, `/pricing` for a locked one. */
  href: string;
  unlocked: boolean;
  done: number;
  total: number;
  price: number;
  /** Exactly one plate per view carries the filled mint control. */
  primary?: boolean;
  /** One line under the cover; the library passes the book's promise. */
  note?: string;
}

export function BookPlate({
  book,
  href,
  unlocked,
  done,
  total,
  price,
  primary = false,
  note,
}: BookPlateProps) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <article
      className={`bookplate bookplate--${book.slug}${unlocked ? "" : " bookplate--locked"}`}
    >
      <Link href={href} className="bookplate__cover">
        <Image
          src={COVER_MAP[book.slug] ?? FALLBACK_COVER}
          alt={`Sampul ${book.title}`}
          width={368}
          height={515}
          sizes="(min-width: 64rem) 360px, (min-width: 48rem) 45vw, 90vw"
        />
      </Link>

      <div className="bookplate__body">
        <span className="bookplate__tier">{book.levelLabel}</span>
        <span className="bookplate__title">{book.title}</span>
        <span className="bookplate__meta">
          {book.chapters.length} bab · {total} bagian
        </span>
      </div>

      {note ? <p className="bookplate__note">{note}</p> : null}

      {unlocked ? (
        <>
          <p className="bookplate__progress">
            <span>
              {done} / {total} bagian
            </span>
            <span>{pct}%</span>
          </p>
          {/* The row is reserved at 0% too, so every plate's footer sits on one line. */}
          <div className="bar" aria-hidden="true" style={pct > 0 ? undefined : { visibility: "hidden" }}>
            <span className="bar__fill" style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <p className="bookplate__progress">Sekali bayar {priceLabel(price)}</p>
      )}

      <div className="bookplate__foot">
        <Link href={`/books/${book.slug}`} className="text-link">
          Detail
        </Link>
        <Link href={href} className={primary ? "btn btn--sm" : "btn btn--quiet btn--sm"}>
          {unlocked ? "Baca" : "Buka akses"}
        </Link>
      </div>
    </article>
  );
}
