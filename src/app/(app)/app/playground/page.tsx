import type { Metadata } from "next";
import { AppPlayground } from "./app-playground";
import { requireUser } from "@/lib/auth";
import { books } from "@/content/books";
import { accessFor, canOpen } from "@/lib/entitlements";
import { bookPrice } from "@/content/plans";
import { prisma } from "@/lib/prisma";
import { extractBookLessons, STARTER_LESSONS } from "@/lib/playground/lessons";

export const metadata: Metadata = {
  title: "Playground | LOCK.IN",
  description: "Studio belajar kode dengan Python, JavaScript, HTML, dan Terminal Shell.",
};

export default async function AppPlaygroundPage({
  searchParams,
}: {
  searchParams: Promise<{ mentor?: string | string[] }>;
}) {
  const session = await requireUser();
  const access = await accessFor(session.user.id);

  const unlockedBooks = books.filter((book) =>
    canOpen(access, { slug: book.slug, priceIdr: bookPrice(book.slug) }),
  );
  const lessons = [...STARTER_LESSONS, ...extractBookLessons(unlockedBooks)];

  const [savedRows, params] = await Promise.all([
    prisma.snippet.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
      take: 24,
      select: { id: true, title: true, language: true, code: true },
    }),
    searchParams,
  ]);

  return (
    <AppPlayground
      userId={session.user.id}
      lessons={lessons}
      initialSnippets={savedRows}
      mentorOpen={params.mentor === "1"}
    />
  );
}