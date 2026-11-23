import Link from "next/link";
import type { Metadata } from "next";

import "./books.css";
import { books } from "@/content/books";
import { BookShelfCatalog } from "@/components/marketing/book-shelf-catalog";

export const metadata: Metadata = {
  title: "Katalog E-Books & Interactive Manuals | LOCK.IN",
  description:
    "Katalog seri e-book interaktif untuk developer. 15-25 halaman padat, sandbox 4 bahasa di peramban, tantangan QR fisik, dan sistem bimbingan Socratic AI.",
};

interface BooksPageProps {
  searchParams: Promise<{ tier?: string }>;
}

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const { tier } = await searchParams;
  const activeTier = tier?.toLowerCase() ?? "all";

  return (
    <div className="section books-page-section">
      <div className="container">
        {/* Main 3D Bookshelf Catalog */}
        <BookShelfCatalog books={books} initialTier={activeTier} />

        {/* Bundle Upsell Callout Banner */}
        <section className="books-bundle-banner" data-reveal="up">
          <div className="books-bundle-banner__content">
            <span className="books-bundle-banner__badge">PENAWARAN SPESIAL</span>
            <h2 className="books-bundle-banner__title">
              Miliki Semua Seri Lengkap Hanya <span className="highlight-mint">Rp20.000</span>
            </h2>
            <p className="books-bundle-banner__desc">
              Dapatkan akses langsung seluruh seri modul dari Beginner, Intermediate, hingga Expert tanpa perlu membeli satuan. Termasuk pembaruan edisi selamanya dan akses penuh ke playground.
            </p>
          </div>

          <div className="books-bundle-banner__action">
            <Link href="/pricing" className="btn btn--accent books-bundle-banner__btn">
              Beli Paket Bundle
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
            <span className="books-bundle-banner__subtext">Hemat hingga 85% dibanding beli satuan</span>
          </div>
        </section>

        {/* Value Proposition Deck */}
        <section className="books-ecosystem" data-reveal="up">
          <div className="books-ecosystem__head">
            <h2>Standar Kualitas <span className="highlight-mint">LOCK.IN</span></h2>
            <p style={{ color: "var(--color-ink-2)", maxWidth: "60ch", margin: "var(--space-2xs) auto 0" }}>
              Buku yang dirancang dari nol untuk cara kerja developer modern.
            </p>
          </div>

          <div className="books-ecosystem__grid">
            <div className="books-ecosystem__card">
              <h4>In-Browser Execution</h4>
              <p>
                Setiap baris kode diuji dan dieksekusi langsung di peramban Anda. Eksperimen dengan HTML, JavaScript, Python Pyodide, dan Linux BusyBox WASM tanpa ribet konfigurasi lokal.
              </p>
            </div>

            <div className="books-ecosystem__card">
              <h4>Physical QR Bridges</h4>
              <p>
                Membaca versi cetak? Setiap bab dilengkapi kode QR presisi tinggi yang langsung membuka repositori starter GitHub, kuis interaktif, dan simulasi lab peramban.
              </p>
            </div>

            <div className="books-ecosystem__card">
              <h4>Socratic AI Hints</h4>
              <p>
                Asisten AI kami tidak langsung memberikan jawaban instan. Sistem mendiagnosis kebingungan Anda dan memandu langkah demi langkah agar pemahaman terbangun kokoh.
              </p>
            </div>

            <div className="books-ecosystem__card">
              <h4>XP &amp; Verified Badges</h4>
              <p>
                Dapatkan poin pengalaman untuk setiap checkpoint bab yang selesai. Kumpulkan streak harian dan tukarkan XP untuk cheatsheet sintaks esensial.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
