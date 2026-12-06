import Link from "next/link";
import type { Metadata } from "next";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { levelProgress } from "@/lib/gamification/xp";
import { nextNode } from "@/lib/roadmap";
import { books } from "@/content/books";
import { bookPrice } from "@/content/plans";
import { accessFor, canOpen } from "@/lib/entitlements";
import { priceLabel } from "@/lib/format";
import { BookPlate } from "@/components/app/book-plate";

export const metadata: Metadata = {
  title: "Dashboard | LOCK.IN",
  description: "Your daily developer learning headquarters.",
};

const TOOLS = [
  { href: "/app/playground", label: "Code Playground", sub: "Latihan Python, JS, HTML & Shell" },
  {
    href: "/app/playground?mentor=1",
    label: "Socratic AI Mentor",
    sub: "Diskusi materi e-book dengan AI",
  },
  { href: "/app/quests", label: "Quests & QR", sub: "Klaim XP dari tantangan buku" },
  { href: "/app/badges", label: "Badges", sub: "Milestone belajar Anda" },
  { href: "/app/rewards", label: "XP Rewards", sub: "Voucher dan cheatsheet eksklusif" },
  { href: "/app/leaderboard", label: "Leaderboard", sub: "Peringkat mingguan pembelajar" },
];

export default async function LearnerDashboardPage() {
  const session = await requireUser();
  const userId = session.user.id;

  const [profile, completedSections, next, recentEvents, access] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { xp: true, streakCurrent: true, streakBest: true },
    }),
    prisma.readingProgress.findMany({
      where: { userId, completedAt: { not: null } },
      select: { bookSlug: true },
    }),
    nextNode(userId),
    prisma.xpEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    accessFor(userId),
  ]);

  const xp = profile?.xp ?? 0;
  const streak = profile?.streakCurrent ?? 0;
  const lp = levelProgress(xp);

  const progressByBook = completedSections.reduce<Record<string, number>>((acc, row) => {
    acc[row.bookSlug] = (acc[row.bookSlug] ?? 0) + 1;
    return acc;
  }, {});

  const progressCount = completedSections.length;
  const totalSections = books.reduce(
    (sum, b) => sum + b.chapters.reduce((s, c) => s + c.sections.length, 0),
    0,
  );

  const isOpen = (slug: string) => canOpen(access, { slug, priceIdr: bookPrice(slug) });

  const nextBook = next ? books.find((b) => b.slug === next.bookSlug) : undefined;
  const nextOpen = next ? isOpen(next.bookSlug) : false;
  const nextDone = next ? (progressByBook[next.bookSlug] ?? 0) : 0;
  const nextTotal = nextBook
    ? nextBook.chapters.reduce((sum, c) => sum + c.sections.length, 0)
    : 0;
  const nextPct = nextTotal > 0 ? Math.round((nextDone / nextTotal) * 100) : 0;

  const firstName = session.user.name?.split(" ")[0] ?? "Learner";
  const started = progressCount > 0;

  const lead = !next
    ? {
        eyebrow: `Halo ${firstName} · Semua bagian selesai`,
        title: "Materi yang tersedia sudah tuntas",
        context: `${progressCount} bagian selesai. Tantangan berikutnya ada di playground dan quest.`,
        href: "/app/playground",
        cta: "Buka playground",
        bar: null,
      }
    : nextOpen
      ? {
          eyebrow: `Halo ${firstName} · ${started ? "Lanjutkan" : "Mulai dari"}`,
          title: next.node.title,
          context: `${next.bookTitle} · ${next.chapterTitle} · ${nextDone} dari ${nextTotal} bagian`,
          href: `/app/books/${next.bookSlug}`,
          cta: started ? "Lanjutkan belajar" : "Mulai belajar",
          bar: nextPct,
        }
      : {
          eyebrow: `Halo ${firstName} · Lanjutkan`,
          title: next.node.title,
          context: `${next.bookTitle} · ${next.chapterTitle} · belum terbuka, sekali bayar ${priceLabel(
            bookPrice(next.bookSlug),
          )}`,
          href: "/pricing",
          cta: "Buka akses",
          bar: null,
        };

  return (
    <div className="dash">
      <section className="dash-lead" aria-labelledby="dash-lead-title">
        <span className="dash-lead__level" aria-hidden="true">
          {String(lp.level).padStart(2, "0")}
        </span>
        <p className="eyebrow">{lead.eyebrow}</p>
        <h1 id="dash-lead-title" className="title-display dash-lead__title">
          {lead.title}
        </h1>
        <p className="context-line">{lead.context}</p>
        {lead.bar === null || lead.bar <= 0 ? null : (
          <div className="bar dash-lead__bar" aria-hidden="true">
            <span className="bar__fill" style={{ width: `${lead.bar}%` }} />
          </div>
        )}
        <Link href={lead.href} className="btn">
          {lead.cta}
        </Link>
      </section>

      <dl className="dash-stats">
        <div className="dash-stats__item">
          <dt className="dash-stats__label">Streak harian</dt>
          <dd className="dash-stats__value">{streak} hari</dd>
        </div>
        <div className="dash-stats__item">
          <dt className="dash-stats__label">Total XP</dt>
          <dd className="dash-stats__value">{xp}</dd>
        </div>
        <div className="dash-stats__item">
          <dt className="dash-stats__label">Bagian selesai</dt>
          <dd className="dash-stats__value">
            {progressCount} / {totalSections}
          </dd>
        </div>
      </dl>

      <section className="dash-shelf" aria-labelledby="dash-shelf-title">
        <div className="dash-head">
          <h2 id="dash-shelf-title" className="dash-head__title">
            Rak buku
          </h2>
          <Link href="/app/library" className="text-link">
            Semua buku
          </Link>
        </div>
        <div className="cols-3">
          {books.map((book, index) => {
            const open = isOpen(book.slug);
            const total = book.chapters.reduce((sum, c) => sum + c.sections.length, 0);
            return (
              <BookPlate
                key={book.slug}
                book={book}
                index={index}
                href={open ? `/app/books/${book.slug}` : "/pricing"}
                unlocked={open}
                done={progressByBook[book.slug] ?? 0}
                total={total}
                price={bookPrice(book.slug)}
              />
            );
          })}
        </div>
      </section>

      <div className="dash-split">
        <section className="dash-list" aria-labelledby="dash-xp-title">
          <div className="dash-head">
            <h2 id="dash-xp-title" className="dash-head__title">
              Aktivitas terakhir
            </h2>
          </div>
          {recentEvents.length === 0 ? (
            <p className="dash-empty">
              Belum ada XP tercatat. Selesaikan bagian pertama di rak buku untuk membuka catatan ini.
            </p>
          ) : (
            <ul className="dash-rows">
              {recentEvents.map((ev) => (
                <li key={ev.id} className="dash-row">
                  <span className="dash-row__label">{ev.source.replace("_", " ")}</span>
                  <span className="dash-row__value">+{ev.amount} XP</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dash-list" aria-labelledby="dash-tools-title">
          <div className="dash-head">
            <h2 id="dash-tools-title" className="dash-head__title">
              Alat dan tantangan
            </h2>
          </div>
          <ul className="dash-rows">
            {TOOLS.map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href} className="dash-row dash-row--link">
                  <span>
                    <span className="dash-row__label">{tool.label}</span>
                    <span className="dash-row__sub">{tool.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}