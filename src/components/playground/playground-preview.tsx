"use client";

import { useState, useId } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { motionTransitions } from "@/lib/motion-tokens";

interface RuntimeSample {
  id: string;
  label: string;
  title: string;
  summary: string;
  exampleLines: string[];
  outputLines: string[];
}

const SAMPLES: RuntimeSample[] = [
  {
    id: "python",
    label: "Python",
    title: "Analisis Log & Skrip Python di Browser",
    summary: "Jalankan fungsi, olah daftar data, dan lihat hasilnya langsung tanpa instalasi.",
    exampleLines: [
      'logs = ["INFO boot", "ERROR timeout", "INFO ready", "ERROR retry"]',
      'errors = [line for line in logs if line.startswith("ERROR")]',
      'print(f"Total log: {len(logs)}")',
      'print(f"Error ditemukan: {len(errors)}")',
    ],
    outputLines: ["Total log: 4", "Error ditemukan: 2"],
  },
  {
    id: "javascript",
    label: "JavaScript",
    title: "Logika Interaktif di Web Worker",
    summary: "Uji fungsi, manipulasi array, dan state aplikasi dalam lingkungan terisolasi.",
    exampleLines: [
      'const tasks = [{ title: "Baca Bab 1", done: true }, { title: "Quest", done: false }];',
      "const remaining = tasks.filter((t) => !t.done).length;",
      'console.log("Sisa tugas:", remaining);',
    ],
    outputLines: ["Sisa tugas: 1"],
  },
  {
    id: "html",
    label: "HTML & CSS",
    title: "Pratinjau Layout HTML & CSS Langsung",
    summary: "Susun elemen halaman, atur jarak dan warna, lalu lihat tampilannya seketika.",
    exampleLines: [
      '<article class="card">',
      "  <span>Bab 02</span>",
      "  <h3>Box Model & Spacing</h3>",
      "  <p>Margin, padding, dan border dalam satu kartu.</p>",
      "</article>",
    ],
    outputLines: [
      "Bab 02",
      "Box Model & Spacing",
      "Margin, padding, dan border dalam satu kartu.",
    ],
  },
  {
    id: "shell",
    label: "Linux Shell",
    title: "Perintah Terminal & Virtual Filesystem",
    summary: "Praktikkan perintah ls, grep, cat, dan pipe langsung di filesystem virtual browser.",
    exampleLines: [
      "ls -1 workspace/",
      'grep "ERROR" workspace/app.log | wc -l',
    ],
    outputLines: ["app.log", "config.json", "2"],
  },
];

export function PlaygroundPreview() {
  const [activeId, setActiveId] = useState("python");
  const tabId = useId();
  const active = SAMPLES.find((s) => s.id === activeId) ?? SAMPLES[0];

  return (
    <div
      style={{
        maxWidth: "880px",
        marginInline: "auto",
        borderRadius: "var(--radius-card)",
        border: "1px solid var(--color-rule)",
        background: "var(--color-paper-3)",
        overflow: "hidden",
        boxShadow: "var(--shadow-card)",
        fontFamily: "var(--font-body)",
      }}
    >
      {/* Top Tab Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-sm)",
          padding: "12px 20px",
          background: "var(--color-paper)",
          borderBottom: "1px solid var(--color-rule)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "4px",
            padding: "4px",
            borderRadius: "10px",
            background: "var(--color-paper-2)",
            border: "1px solid var(--color-rule)",
          }}
        >
          {SAMPLES.map((item) => {
            const isSelected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                style={{
                  position: "relative",
                  zIndex: 0,
                  padding: "6px 14px",
                  borderRadius: "7px",
                  border: "none",
                  background: "transparent",
                  color: isSelected ? "var(--color-paper)" : "var(--color-ink-2)",
                  fontFamily: "var(--font-body)",
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {isSelected && (
                  <motion.div
                    layoutId={`pgPreviewTab-${tabId}`}
                    transition={motionTransitions.springSnappy}
                    style={{
                      position: "absolute",
                      inset: 0,
                      zIndex: -1,
                      borderRadius: "7px",
                      background: "var(--color-forest)",
                    }}
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>

        <span
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: 600,
            color: "var(--color-ink-2)",
          }}
        >
          Cuplikan Fitur
        </span>
      </div>

      {/* Main Content */}
      <div style={{ padding: "var(--space-lg)", display: "grid", gap: "var(--space-md)" }}>
        <div>
          <h2
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: "var(--text-lg)",
              fontWeight: 800,
              color: "var(--color-ink)",
            }}
          >
            {active.title}
          </h2>
          <p
            style={{
              margin: "6px 0 0",
              fontSize: "var(--text-sm)",
              color: "var(--color-ink-2)",
              lineHeight: 1.55,
            }}
          >
            {active.summary}
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "var(--space-md)",
          }}
        >
          <div
            style={{
              padding: "var(--space-md)",
              borderRadius: "10px",
              background: "#132a1d",
              color: "#f1f1eb",
              fontFamily: "var(--font-body)",
              fontSize: "var(--text-sm)",
              lineHeight: 1.65,
            }}
          >
            <div
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: 700,
                color: "var(--color-accent)",
                marginBottom: "8px",
              }}
            >
              Contoh Masukan
            </div>
            <div style={{ display: "grid", gap: "2px" }}>
              {active.exampleLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: "var(--space-md)",
              borderRadius: "10px",
              background: "var(--color-paper-2)",
              border: "1px solid var(--color-rule)",
              color: "var(--color-ink)",
              fontFamily: "var(--font-body)",
              fontSize: "var(--text-sm)",
              lineHeight: 1.65,
            }}
          >
            <div
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: 700,
                color: "var(--color-forest)",
                marginBottom: "8px",
              }}
            >
              Hasil Output
            </div>
            <div style={{ display: "grid", gap: "2px" }}>
              {active.outputLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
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
            Login untuk menulis dan menjalankan kode di Playground.
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <Link href="/login?next=/playground" className="btn btn--sm">
            Login
          </Link>
          <Link href="/register" className="btn btn--quiet btn--sm">
            Daftar Gratis
          </Link>
        </div>
      </div>
    </div>
  );
}
