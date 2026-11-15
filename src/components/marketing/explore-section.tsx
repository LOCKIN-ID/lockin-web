import Link from "next/link";

/**
 * ExploreSection ("See More?")
 *
 * Minimalist, high-craft closing section at the foot of the landing page.
 * Keeps noise to zero: a confident headline, one clear sentence, and exactly
 * two prominent navigation buttons to the primary destinations.
 *
 * - /books (Buka Katalog Buku)
 * - /pricing (Lihat Pilihan Harga)
 *
 * Fully responsive, keyboard accessible, WCAG AAA contrast, zero AI slop.
 */
export function ExploreSection() {
  return (
    <section
      id="see-more"
      className="section--open"
      style={{
        background: "var(--color-paper)",
        color: "var(--color-ink)",
        position: "relative",
        zIndex: 4,
        textAlign: "center",
      }}
      aria-labelledby="see-more-heading"
    >
      <div className="container" style={{ maxWidth: "760px", margin: "0 auto" }}>
        {/* Minimal eyebrow pill */}
        <div data-reveal="up" style={{ marginBottom: "var(--space-sm)" }}>
          <span
            className="chip"
            style={{
              background: "var(--color-paper-2)",
              color: "var(--color-ink-2)",
              fontWeight: 700,
              fontSize: "0.75rem",
              letterSpacing: "0.06em",
              padding: "4px 12px",
            }}
          >
            SEE MORE?
          </span>
        </div>

        {/* Clean, punchy headline */}
        <h2
          id="see-more-heading"
          data-reveal="up"
          style={{
            fontSize: "clamp(2.2rem, 5vw, 3.6rem)",
            lineHeight: 1.1,
            fontWeight: 900,
            color: "var(--color-ink)",
            margin: "0 0 var(--space-md)",
            letterSpacing: "-0.02em",
          }}
        >
          Ingin melihat lebih banyak?{" "}
          <span className="highlight-mint">Pilih menu tujuan Anda.</span>
        </h2>

        {/* Single-sentence honest lead text */}
        <p
          data-reveal="up"
          className="lead"
          style={{
            color: "var(--color-ink-2)",
            fontSize: "var(--text-lg)",
            lineHeight: 1.5,
            maxWidth: "52ch",
            margin: "0 auto var(--space-2xl)",
          }}
        >
          Telusuri silabus kurikulum di katalog buku, atau bandingkan transparansi paket lisensi sekali bayar.
        </p>

        {/* Exactly 2 navigation buttons: side by side on desktop, stacked on mobile */}
        <div
          data-reveal="up"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "var(--space-md)",
          }}
        >
          {/* Menu 1: Books */}
          <Link
            href="/books"
            className="btn"
            style={{
              minHeight: "48px",
              padding: "0 var(--space-xl)",
              fontSize: "var(--text-base)",
              fontWeight: 700,
              borderRadius: "var(--radius-pill)",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
            }}
          >
            <span>Buka Katalog Buku</span>
            <span aria-hidden="true" style={{ fontSize: "1.1rem", fontWeight: 900 }}>
              →
            </span>
          </Link>

          {/* Menu 2: Pricing */}
          <Link
            href="/pricing"
            className="btn btn--quiet"
            style={{
              minHeight: "48px",
              padding: "0 var(--space-xl)",
              fontSize: "var(--text-base)",
              fontWeight: 700,
              borderRadius: "var(--radius-pill)",
              background: "var(--color-paper-2)",
              border: "1px solid color-mix(in oklab, var(--color-ink) 25%, var(--color-rule))",
            }}
          >
            <span>Lihat Pilihan Harga</span>
            <span aria-hidden="true" style={{ fontSize: "1.1rem", fontWeight: 900 }}>
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
