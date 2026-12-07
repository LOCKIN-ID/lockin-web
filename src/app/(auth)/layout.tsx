import type { ReactNode } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { TornPaperEdge } from "@/components/brand/torn-paper";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateRows: "auto auto 1fr auto auto",
        background: "var(--color-paper)",
      }}
    >
      <header
        className="band-deep"
        style={{
          padding: "var(--space-md) var(--space-xl)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "var(--space-md)",
        }}
      >
        <Link href="/" aria-label="LOCK.IN home">
          <Wordmark height={26} />
        </Link>
        <Link
          href="/"
          className="btn btn--quiet btn--sm"
          style={{
            background: "rgba(241, 241, 235, 0.1)",
            borderColor: "rgba(241, 241, 235, 0.3)",
            color: "var(--color-paper)",
          }}
        >
          &larr; Back to website
        </Link>
      </header>

      <TornPaperEdge variant="dark-to-paper" index={0} />

      <main style={{ display: "grid", placeItems: "center", padding: "var(--space-xl) var(--space-md)" }}>
        <div style={{ width: "100%", maxWidth: "440px" }}>{children}</div>
      </main>

      <TornPaperEdge variant="paper-to-dark" index={3} />

      <footer
        className="band-deep"
        style={{
          padding: "var(--space-lg) var(--space-md)",
          textAlign: "center",
          fontSize: "var(--text-xs)",
          color: "rgba(241, 241, 235, 0.85)",
        }}
      >
        LOCK.IN &copy; {new Date().getFullYear()} · Short, interactive e-books.
      </footer>
    </div>
  );
}
