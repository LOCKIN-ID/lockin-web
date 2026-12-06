"use client";

import "@/app/(marketing)/playground/playground.css";
import { TornPaperEdge } from "@/components/brand/torn-paper";
import {
  FernwayPlayground,
  type SavedSnippetItem,
} from "@/components/playground/fernway-playground";
import type { LearningLesson } from "@/lib/playground/lessons";

interface AppPlaygroundProps {
  userId: string;
  lessons: LearningLesson[];
  initialSnippets: SavedSnippetItem[];
}

export function AppPlayground({
  userId,
  lessons,
  initialSnippets,
}: AppPlaygroundProps) {
  return (
    <div className="pg-page-root">
      <section className="pg-head-band">
        <div className="container">
          <header className="pg-pagehead">
            <div className="pg-pagehead__text">
              <span className="pg-pagehead__eyebrow">RUANG PRAKTIK AKUN</span>
              <h1 className="pg-pagehead__title">
                Learning <span className="highlight-mint">Playground</span>
              </h1>
              <p className="pg-pagehead__lead">
                Seluruh latihan interaktif dari buku yang kamu miliki, lengkap dengan penyimpanan snippet dan Terminal Linux Shell.
              </p>
            </div>
          </header>
        </div>
      </section>

      <TornPaperEdge variant="paper-to-dark" index={2} />

      <section className="pg-studio-band" aria-label="Workspace Belajar Akun">
        <div className="container">
          <FernwayPlayground
            lessons={lessons}
            userId={userId}
            initialSnippets={initialSnippets}
          />
        </div>
      </section>

      <TornPaperEdge variant="dark-to-paper" index={4} />
    </div>
  );
}
