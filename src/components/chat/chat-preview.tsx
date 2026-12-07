import Link from "next/link";
import { Bot, Lock, User } from "lucide-react";

export function ChatPreview() {
  return (
    <div
      className="container"
      style={{
        paddingBlock: "var(--space-xl) var(--space-2xl)",
        fontFamily: "var(--font-body)",
      }}
    >
      <div
        style={{
          maxWidth: "820px",
          marginInline: "auto",
          borderRadius: "var(--radius-card)",
          border: "1px solid var(--color-rule)",
          background: "var(--color-paper-3)",
          overflow: "hidden",
          boxShadow: "var(--shadow-card)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--space-sm)",
            padding: "14px 20px",
            background: "var(--color-paper)",
            borderBottom: "1px solid var(--color-rule)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Bot size={18} color="var(--color-forest)" />
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 700, color: "var(--color-ink)" }}>
              Socratic AI Mentor
            </span>
          </div>

          <span
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: 600,
              color: "var(--color-ink-2)",
            }}
          >
            Cuplikan
          </span>
        </div>

        {/* Sample Dialogue */}
        <div
          style={{
            padding: "var(--space-lg)",
            display: "grid",
            gap: "var(--space-md)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", alignItems: "flex-start" }}>
            <div
              style={{
                maxWidth: "52ch",
                padding: "12px 16px",
                borderRadius: "12px",
                background: "var(--color-forest)",
                color: "var(--color-paper)",
                fontSize: "var(--text-sm)",
                lineHeight: 1.55,
              }}
            >
              Kenapa perulangan while count &lt; 5 di skrip Python saya tidak pernah berhenti?
            </div>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "var(--color-paper-2)",
                border: "1px solid var(--color-rule)",
                color: "var(--color-ink)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <User size={16} />
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "color-mix(in oklab, var(--color-accent) 28%, var(--color-paper))",
                color: "var(--color-accent-ink)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <Bot size={16} />
            </div>
            <div
              style={{
                maxWidth: "56ch",
                padding: "12px 16px",
                borderRadius: "12px",
                background: "var(--color-paper)",
                border: "1px solid var(--color-rule)",
                color: "var(--color-ink)",
                fontSize: "var(--text-sm)",
                lineHeight: 1.6,
              }}
            >
              <p style={{ margin: "0 0 6px", color: "var(--color-ink-2)" }}>
                Pertanyaan bagus. Coba perhatikan kembali baris di dalam blok perulangan Anda:
              </p>
              <p style={{ margin: 0, fontWeight: 600 }}>
                Apakah nilai variabel count berubah di setiap iterasi, atau nilainya tetap sama sehingga kondisi count &lt; 5 selalu bernilai benar?
              </p>
            </div>
          </div>
        </div>

        {/* Login Gate Bar */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--space-md)",
            padding: "16px 20px",
            background: "var(--color-paper)",
            borderTop: "1px solid var(--color-rule)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--color-ink)" }}>
            <Lock size={16} color="var(--color-forest)" />
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>
              Login untuk mulai berdiskusi dengan AI Mentor.
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <Link
              href={`/login?next=${encodeURIComponent("/app/playground?mentor=1")}`}
              className="btn btn--sm"
            >
              Login
            </Link>
            <Link href="/register" className="btn btn--quiet btn--sm">
              Daftar Gratis
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
