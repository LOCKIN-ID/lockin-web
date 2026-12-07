import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma's SQLite driver adapters load native modules (`better-sqlite3` above all);
  // they must stay outside the server bundle.
  serverExternalPackages: [
    "@prisma/client",
    "@prisma/adapter-better-sqlite3",
    "@prisma/adapter-libsql",
    "@prisma/adapter-d1",
    "better-sqlite3",
  ],
  /**
   * Paid decks and e-books ship as files under `public/ebooks`, which the static file
   * handler would hand to anyone who guesses the URL. `beforeFiles` runs before the
   * filesystem, so `/ebooks/<slug>.pdf` always lands on the entitlement gate in
   * `/api/ebooks/[slug]/pdf`; the covers (`*.png`) are untouched.
   */
  async rewrites() {
    return {
      beforeFiles: [{ source: "/ebooks/:slug.pdf", destination: "/api/ebooks/:slug/pdf" }],
    };
  },
};

export default nextConfig;
