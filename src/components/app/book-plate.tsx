import Link from "next/link";

import type { BookContent } from "@/content/types";
import { priceLabel } from "@/lib/format";

export interface BookPlateProps {
  book: BookContent;
  /** 1-based position in the shelf; the cover prints it as `01`, `02`, `03`. */
  index: number;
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
  index,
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
    <article className={unlocked ? "plate" : "plate plate--locked"}>
      <Link href={href} className="plate__cover">
        <span className="plate__num" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="plate__tier">{book.levelLabel}</span>
        <span className="plate__title">{book.title}</span>
        <span className="plate__meta">
          {book.chapters.length} bab · {total} bagian
        </span>
      </Link>

      {note ? <p className="plate__note">{note}</p> : null}

      {unlocked ? (
        <>
          <p className="plate__progress">
            <span>
              {done} / {total} bagian
            </span>
            <span>{pct}%</span>
          </p>
          <div className="bar" aria-hidden="true">
            <span className="bar__fill" style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <p className="plate__progress">Sekali bayar {priceLabel(price)}</p>
      )}

      <div className="plate__foot">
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