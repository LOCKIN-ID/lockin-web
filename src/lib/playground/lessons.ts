import type { BookContent } from "@/content/types";
import type { PanelLang } from "@/lib/playground/snippets";

export interface LearningLesson {
  id: string;
  fileName: string;
  title: string;
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  goal: string;
  lang: PanelLang;
  code: string;
  badge: string;
  order: number;
}

const EXT_BY_LANG: Record<PanelLang, string> = {
  python: "py",
  js: "js",
  html: "html",
  shell: "sh",
};

export const LANG_LABEL: Record<PanelLang, string> = {
  python: "Python",
  js: "JavaScript",
  html: "HTML",
  shell: "Shell",
};

function slugifyFilePart(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 26);
}

/**
 * Curated starter labs covering all four supported languages so anyone opening
 * `/playground` immediately gets hands-on learning material aligned with LOCK.IN.
 */
export const STARTER_LESSONS: LearningLesson[] = [
  {
    id: "starter-python-budget",
    fileName: "weekly_budget_report.py",
    title: "Laporan Anggaran Mingguan",
    bookSlug: "starter",
    bookTitle: "Starter Lab",
    chapterTitle: "Variabel & Ringkasan Data",
    goal: "Gunakan variabel numerik dan f-string untuk merangkum pengeluaran mingguan di Python.",
    lang: "python",
    badge: "Python",
    order: 1,
    code: `# Latihan 1: Ringkasan pengeluaran mingguan
groceries = 425000
commute = 115000
utilities = 180000

total = groceries + commute + utilities
categories = [
    ("Belanja Harian", groceries),
    ("Transportasi", commute),
    ("Utilitas", utilities),
]

print(f"Total minggu ini: Rp {total:,}")
print("-" * 34)
for name, amount in categories:
    share = (amount / total) * 100
    print(f"{name:<16} Rp {amount:>8,} ({share:4.1f}%)")`,
  },
  {
    id: "starter-html-card",
    fileName: "kartu_catatan.html",
    title: "Kartu Catatan Belajar",
    bookSlug: "starter",
    bookTitle: "Starter Lab",
    chapterTitle: "Struktur Semantik & Gaya",
    goal: "Susun tag HTML semantik dan aturan CSS dasar lalu lihat pratinjau langsungnya.",
    lang: "html",
    badge: "HTML",
    order: 2,
    code: `<style>
  .study-card {
    max-width: 440px;
    padding: 20px;
    border: 1px solid #d5d2c8;
    border-radius: 12px;
    background: #fcfbf9;
    font-family: system-ui, sans-serif;
  }
  .study-tag {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgba(47, 111, 99, 0.12);
    color: #2f6f63;
    font-size: 12px;
    font-weight: 600;
  }
  .study-card h2 { margin: 10px 0 6px; color: #14171b; }
  .study-card p { margin: 0; color: #5a605c; line-height: 1.5; }
</style>

<article class="study-card">
  <span class="study-tag">Modul Web Dasar</span>
  <h2>Tag yang tepat membuat dokumen jelas</h2>
  <p>Ubah isi judul atau warna aksen CSS di editor, lalu tekan <strong>Run</strong> untuk melihat hasilnya.</p>
</article>`,
  },
  {
    id: "starter-js-scores",
    fileName: "analisis_kuis.js",
    title: "Filter & Rata-Rata Kuis",
    bookSlug: "starter",
    bookTitle: "Starter Lab",
    chapterTitle: "Array & Fungsi Murni",
    goal: "Saring nilai yang lulus dan hitung rata-ratanya memakai filter serta reduce di JavaScript.",
    lang: "js",
    badge: "JavaScript",
    order: 3,
    code: `// Latihan JavaScript: mengolah daftar skor latihan
const attempts = [
  { topic: "HTML Dasar", score: 88 },
  { topic: "CSS Layout", score: 64 },
  { topic: "Fungsi JS", score: 92 },
  { topic: "CLI Navigasi", score: 78 },
];

const passed = attempts.filter((item) => item.score >= 75);
const average =
  passed.reduce((sum, item) => sum + item.score, 0) / passed.length;

console.log("Sesi lulus:", passed.map((item) => item.topic).join(", "));
console.log("Rata-rata skor lulus:", average.toFixed(1));`,
  },
  {
    id: "starter-shell-explorer",
    fileName: "cek_workspace.sh",
    title: "Eksplorasi Folder & CSV",
    bookSlug: "starter",
    bookTitle: "Starter Lab",
    chapterTitle: "Dasar Terminal Linux",
    goal: "Pahami lokasi direktori kerja dan inspeksi isi file teks langsung di Linux Shell.",
    lang: "shell",
    badge: "Shell",
    order: 4,
    code: `pwd
ls -la
echo "--- Isi notes.txt ---"
cat notes.txt
echo "--- Isi harga.csv ---"
cat harga.csv`,
  },
];

/**
 * Extracts runnable learning blocks from LOCK.IN curriculum modules.
 * For public visitors (`maxPerBook > 0`), caps each book to its opening lessons so
 * every track is represented cleanly without overwhelming the explorer.
 */
export function extractBookLessons(
  bookList: BookContent[],
  options?: { maxPerBook?: number },
): LearningLesson[] {
  const extracted: LearningLesson[] = [];
  const maxPerBook = options?.maxPerBook;
  let order = STARTER_LESSONS.length + 1;

  for (const book of bookList) {
    let bookCount = 0;
    for (const chapter of book.chapters) {
      for (const section of chapter.sections) {
        let blockIdx = 0;
        for (const block of section.body) {
          if (block.kind !== "code" || !block.runnable) continue;
          if (maxPerBook !== undefined && bookCount >= maxPerBook) break;

          const lang = block.lang as PanelLang;
          const slugPart = slugifyFilePart(section.title) || `latihan_${blockIdx + 1}`;
          const fileName = `${chapter.id}_${slugPart}.${EXT_BY_LANG[lang]}`;

          extracted.push({
            id: `${book.slug}-${chapter.id}-${section.id}-${blockIdx}`,
            fileName,
            title: section.title,
            bookSlug: book.slug,
            bookTitle: book.title,
            chapterTitle: chapter.title,
            goal: chapter.goal,
            lang,
            code: block.code,
            badge: LANG_LABEL[lang],
            order: order++,
          });

          blockIdx++;
          bookCount++;
        }
        if (maxPerBook !== undefined && bookCount >= maxPerBook) break;
      }
      if (maxPerBook !== undefined && bookCount >= maxPerBook) break;
    }
  }

  return extracted;
}
