/**
 * The 26 print decks, and the three series they belong to.
 *
 * One table, because four surfaces ask the same questions of a slug: is this a deck, what
 * is it called, what colour is its spine, and what does it cost. The price lives on the
 * series, never on the deck, so a deck row can never quote a price of its own.
 *
 * The rows are extracted from the print PDFs in the author's zip (cover: `KODE DOKUMEN`,
 * level, focus minutes, then the title at 20 pt and the blurb just under it); the blurbs
 * of AIE-07, AIE-08 and all four Modul decks were copy-edited by hand. The table validates
 * itself at import, like the books do, so a drift breaks the build instead of rendering a
 * hole on `/books`.
 */

export type DeckSeries = "aie" | "harness" | "modul";
export type DeckLevel = "beginner" | "intermediate" | "advanced" | "expert";

export interface Deck {
  slug: string;
  code: string;
  series: DeckSeries;
  title: string;
  blurb: string;
  level: DeckLevel;
  minutes: number;
  pageCount: number;
}

export interface DeckSeriesMeta {
  /** The tab label, and the tier line on the detail popup. */
  label: string;
  /** The spine fill, one of the three brand tones. */
  spine: string;
  /** The spine label colour, picked to stay legible on `spine`. */
  text: string;
  /** The band tone of the series page the deck belongs to. */
  band: "forest" | "taupe" | "paper";
  /** One line under a deck's title saying what the series is for. */
  promise: string;
  priceIdr: number;
  compareAtIdr: number;
}

export const SERIES: Record<DeckSeries, DeckSeriesMeta> = {
  aie: {
    label: "AI Engineering",
    spine: "#294A31",
    text: "#FAFAF9",
    band: "forest",
    promise: "12 modul: dari token dan vektor di dalam model sampai biaya per tugas yang berhasil.",
    priceIdr: 29000,
    compareAtIdr: 49000,
  },
  harness: {
    label: "Harness",
    spine: "#B3998A",
    text: "#1C241E",
    band: "taupe",
    promise: "10 modul: dari penyebab agen koding gagal sampai merakit harness sendiri.",
    priceIdr: 29000,
    compareAtIdr: 49000,
  },
  modul: {
    label: "Industrial Automation",
    spine: "#E5E0D5",
    text: "#1C241E",
    band: "paper",
    promise: "4 modul: dari I/O mapping dan Ladder Logic sampai Python yang membaca log plant.",
    priceIdr: 29000,
    compareAtIdr: 49000,
  },
};

export const decks: Deck[] = [
  {
    slug: "aie-01-llm-dari-dalam", code: "LCK-AIE-01", series: "aie", level: "beginner", minutes: 22, pageCount: 9,
    title: "LLM dari Dalam: Token, Vektor, dan Mengapa Jawabannya Bisa Salah",
    blurb: "Sebelum bisa dipakai, model harus dibedah: teks dipotong jadi token, token dipetakan ke vektor, dan vektor itu digeser oleh miliaran bobot terlatih. Modul ini membuka kotak itu tanpa matematika yang menakuti.",
  },
  {
    slug: "aie-02-pelatihan-sampling", code: "LCK-AIE-02", series: "aie", level: "beginner", minutes: 24, pageCount: 9,
    title: "Pelatihan dan Sampling: Dari Loss yang Turun ke Jawaban yang Dipilih",
    blurb: "Model belajar dengan menurunkan satu angka, lalu menjawab dengan memilih satu token dari distribusi. Dua mekanisme itulah yang menjelaskan mengapa setelan yang sama bisa jenius di satu tugas dan berhalusinasi di tugas lain.",
  },
  {
    slug: "aie-03-prompt-context", code: "LCK-AIE-03", series: "aie", level: "beginner", minutes: 23, pageCount: 9,
    title: "Prompt vs Context Engineering: Dua Skala Kerja yang Sering Tertukar",
    blurb: "Prompt engineering memperbaiki kalimat. Context engineering memperbaiki apa saja yang ada di jendela saat model dipanggil. Yang kedua menjelaskan mengapa prompt yang bagus bisa tetap gagal.",
  },
  {
    slug: "aie-04-teknik-konteks", code: "LCK-AIE-04", series: "aie", level: "beginner", minutes: 23, pageCount: 9,
    title: "Empat Teknik Konteks: Apa yang Dibuang Saat Jendela Penuh",
    blurb: "Jendela konteks punya batas keras. Modul ini membahas empat cara mengelola batas itu tanpa kehilangan hal yang penting, dan kapan masing-masing dipakai.",
  },
  {
    slug: "aie-05-pipa-rag", code: "LCK-AIE-05", series: "aie", level: "intermediate", minutes: 25, pageCount: 9,
    title: "Pipa RAG: Memberi Model Pengetahuan yang Tidak Ia Miliki",
    blurb: "Model berhenti belajar pada tanggal pelatihan. RAG menyiasatinya dengan mencari dokumen lebih dulu, lalu menaruh hasilnya ke dalam konteks. Modul ini membangun pipa itu dari nol, tanpa pustaka vektor.",
  },
  {
    slug: "aie-06-vector-hnsw", code: "LCK-AIE-06", series: "aie", level: "intermediate", minutes: 24, pageCount: 9,
    title: "Vector Database dan HNSW: Mencari Tetangga Terdekat dalam Jutaan Vektor",
    blurb: "Dengan delapan vektor, membandingkan semuanya masih murah. Dengan sepuluh juta, tidak. Modul ini menjelaskan mengapa indeks khusus vektor ada, dan bagaimana HNSW menukar sedikit ketepatan dengan banyak kecepatan.",
  },
  {
    slug: "aie-07-tool-mcp", code: "LCK-AIE-07", series: "aie", level: "intermediate", minutes: 24, pageCount: 9,
    title: "Tool Calling dan MCP: Model yang Bisa Menyentuh Dunia",
    blurb: "Sampai sini model hanya membaca. Tool calling membuatnya bisa meminta sesuatu dikerjakan, tetapi karena permintaannya datang dari model, setiap argumen harus dianggap tidak tepercaya.",
  },
  {
    slug: "aie-08-agent-loop-memori", code: "LCK-AIE-08", series: "aie", level: "intermediate", minutes: 25, pageCount: 9,
    title: "Agent Loop dan Memori: Dari Chatbot ke Agen",
    blurb: "Chatbot menjawab sekali. Agen mengulang sampai tujuannya tercapai, dan karena mengulang, ia butuh batas, state, dan memori. Modul ini membangun siklus itu dengan delapan langkah dan satu titik pemulihan.",
  },
  {
    slug: "aie-09-eval-rubrik", code: "LCK-AIE-09", series: "aie", level: "expert", minutes: 26, pageCount: 9,
    title: "Eval dan Rubrik: Mengukur yang Tidak Punya assert",
    blurb: "Kode punya assert. Model tidak. Modul ini membangun penggantinya: kriteria yang bisa dinilai, kasus uji yang menjaga diri, dan ambang yang dijalankan sebagai bagian dari alur kerja.",
  },
  {
    slug: "aie-10-judge-guardrail", code: "LCK-AIE-10", series: "aie", level: "expert", minutes: 25, pageCount: 9,
    title: "LLM Judge dan Guardrail: Juri yang Harus Diuji Dulu",
    blurb: "Menilai keluaran dengan model lain menghemat banyak waktu, tetapi menambah satu tebakan baru. Modul ini menguji juri terhadap label manusia sebelum juri itu dipercaya, lalu memasang pagar di input dan output.",
  },
  {
    slug: "aie-11-agentic-multiagen", code: "LCK-AIE-11", series: "aie", level: "expert", minutes: 25, pageCount: 9,
    title: "Pola Agentic dan Multi-Agen: Lebih Banyak Agen Bukan Berarti Lebih Cepat",
    blurb: "Empat pola workflow dan empat arsitektur multi-agen, beserta biaya koordinasi yang sering tidak dihitung. Modul ini membantu memilih pola dari bentuk tugas, bukan dari tren.",
  },
  {
    slug: "aie-12-biaya-realtime", code: "LCK-AIE-12", series: "aie", level: "expert", minutes: 26, pageCount: 9,
    title: "Biaya Token dan Agen Realtime: Menskalakan Tanpa Membakar Anggaran",
    blurb: "Modul penutup: menghitung biaya per tugas yang berhasil, bukan per panggilan, lalu menjaga agen tetap andal saat kejadian datang beruntun.",
  },
  {
    slug: "he-01-kenapa-agen-gagal-dan-harness", code: "LCK-HE-01", series: "harness", level: "beginner", minutes: 24, pageCount: 9,
    title: "Model Pintar Belum Tentu Bekerja Andal: Kenalan dengan Harness Engineering",
    blurb: "Agen koding sering macet, salah tebak, atau mengklaim tugas sudah beres padahal tes masih merah. Sebelum buru-buru ganti model yang lebih mahal, cek dulu infrastruktur di luar bobot model: itulah harness.",
  },
  {
    slug: "he-02-repo-system-of-record-dan-split-instruksi", code: "LCK-HE-02", series: "harness", level: "beginner", minutes: 24, pageCount: 9,
    title: "Repo sebagai Sumber Kebenaran & Seni Memecah File Instruksi",
    blurb: "Bagi agen AI, aturan yang cuma ada di Slack, Confluence, atau kepala senior engineer dianggap tidak ada. Tapi menumpuk semua aturan ke satu file AGENTS.md raksasa justru bikin agen linglung dan boros token.",
  },
  {
    slug: "he-03-kontinuitas-sesi-dan-inisialisasi", code: "LCK-HE-03", series: "harness", level: "beginner", minutes: 25, pageCount: 9,
    title: "Menjaga Konteks Lintas Sesi & Memisahkan Fase Inisialisasi",
    blurb: "Jendela konteks selalu punya batas. Tanpa file handoff di disk, sesi baru memulai dari nol. Tanpa fase inisialisasi khusus, sesi pertama malah habis mengurus setup dan meninggalkan ranjau untuk sesi berikutnya.",
  },
  {
    slug: "he-04-batas-tugas-wip1-dan-feature-list", code: "LCK-HE-04", series: "harness", level: "intermediate", minutes: 24, pageCount: 9,
    title: "Batas Tugas (WIP=1) & Feature List sebagai Primitif Harness",
    blurb: "Minta agen membuat fitur autentikasi, dua jam kemudian 12 file berubah tapi tidak satu pun alur jalan tuntas. Masalahnya: agen tidak punya batas kerja bersamaan dan tidak tahu definisi selesai versi mesin.",
  },
  {
    slug: "he-05-anti-selesai-dini-dan-e2e-testing", code: "LCK-HE-05", series: "harness", level: "intermediate", minutes: 25, pageCount: 9,
    title: "Anti-Klaim Selesai Dini & Kenapa Hanya E2E yang Sah Jadi Bukti",
    blurb: "Unit test semua hijau bukan berarti aplikasi jalan. Jaringan saraf modern cenderung terlalu percaya diri, jadi harness harus mengganti perasaan 'kayaknya sudah beres' dengan pemeriksaan tiga lapis dan pesan error yang memberi tahu cara memperbaikinya.",
  },
  {
    slug: "he-06-observabilitas-dan-clean-state-handoff", code: "LCK-HE-06", series: "harness", level: "intermediate", minutes: 25, pageCount: 9,
    title: "Observabilitas Runtime & Disiplin Clean State di Akhir Sesi",
    blurb: "Agen jalan 20 menit, lalu bilang 'dua tes gagal, mungkin masalah timing'. Tanpa observabilitas, retry cuma tebak-tebakan buta. Tanpa clean state sebelum sesi ditutup, entropi repo menumpuk sampai sesi baru habis waktu hanya untuk bersih-bersih.",
  },
  {
    slug: "he-07-loop-engineering-loop-otonom", code: "LCK-HE-07", series: "harness", level: "expert", minutes: 26, pageCount: 9,
    title: "Loop Engineering: Dari Prompt Manual ke Loop Otonom",
    blurb: "Di modul HE-01 sampai HE-06, kamu masih duduk di depan keyboard memberi instruksi satu demi satu. Loop Engineering memindahkan posisimu ke luar loop: kamu merancang sistem yang memicu, memverifikasi, dan menghentikan agen sendiri.",
  },
  {
    slug: "he-08-graph-engineering-multi-node", code: "LCK-HE-08", series: "harness", level: "expert", minutes: 26, pageCount: 9,
    title: "Graph Engineering: Dari Satu Loop ke Graf Multi-Node",
    blurb: "Ketika satu loop mulai butuh spesialisasi peran, cabang rollback eksplisit, dan isolasi konteks antar penilai, loop tunggal itu berubah menjadi graf: kumpulan node agen, edge routing, dan shared state.",
  },
  {
    slug: "he-09-bedah-harness-pi-dan-claude-code", code: "LCK-HE-09", series: "harness", level: "expert", minutes: 25, pageCount: 9,
    title: "Membedah Harness Nyata: Filosofi Pi vs Claude Code",
    blurb: "Teori lima subsistem harness paling mudah dipahami saat dilihat di produk nyata. Pi memilih inti minimal yang bisa diprogram lewat ekstensi, sementara Claude Code membungkus memori berlapis, compaction lima tahap, dan hooks langsung di dalam produk.",
  },
  {
    slug: "he-10-bedah-codex-deepseek-dan-starter-pack", code: "LCK-HE-10", series: "harness", level: "expert", minutes: 26, pageCount: 9,
    title: "Bedah Harness Codex, DeepSeek & Merakit Starter Pack Sendiri",
    blurb: "Codex membuktikan kekuatan pengurangan dan konvensi repo; DeepSeek Harness menjadikan seluruh harness sebagai sistem operasi berbasis plugin dan event. Di modul penutup ini, kamu merangkai semua pola itu menjadi paket starter siap salin.",
  },
  {
    slug: "modul-01-openplc-v2", code: "LCK-M01-OPLC", series: "modul", level: "beginner", minutes: 25, pageCount: 9,
    title: "Arsitektur Sistem, Komunikasi & Dasar Ladder Logic OpenPLC",
    blurb: "Fondasi Otomasi Industri, I/O Mapping, dan komunikasi Modbus TCP/IP: padat substansi teknis, langsung terhubung ke simulasi praktik nyata.",
  },
  {
    slug: "modul-02-timer-counter-sequence", code: "LCK-M02-TCNT", series: "modul", level: "intermediate", minutes: 25, pageCount: 9,
    title: "Timer, Counter & Sequence: Kendali Berbasis Waktu, Jumlah, dan Urutan",
    blurb: "Lanjutan Modul 01: dari kapan output ON menjadi berapa lama, berapa kali, dan dalam urutan apa, diuji di OpenPLC dengan plant virtual Factory I/O.",
  },
  {
    slug: "modul-03-interlock-fsm-safety", code: "LCK-M03-ISFS", series: "modul", level: "advanced", minutes: 25, pageCount: 9,
    title: "Interlock, State Machine & Safety: Logika Kendali yang Tertib dan Aman",
    blurb: "Modul penutup seri kendali: dari output mana yang ON menjadi perintah mana yang tidak boleh terjadi bersamaan, state mana yang sedang aktif, dan apa yang harus dilakukan ketika sinyal gagal.",
  },
  {
    slug: "modul-04-python-otomasi", code: "LCK-M04-PYOT", series: "modul", level: "intermediate", minutes: 22, pageCount: 9,
    title: "Python untuk Otomasi: Membaca Log, Mengatur Loop, dan Menyusun Sinyal",
    blurb: "Modul penutup seri: controller sudah bicara Modbus, plant sudah bergerak. Sekarang datanya diolah: log dibaca sebagai data, loop dijaga agar tidak berputar tanpa henti, dan perintah dikirim dalam bentuk yang bisa dibaca mesin lain.",
  },
];

const DECK_SLUG = /^[a-z][a-z0-9-]*$/;

function fail(deck: Deck, message: string): never {
  throw new Error(`[content] deck ${deck.slug}: ${message}`);
}

/**
 * Break the build rather than render a hole on `/books`.
 *
 * The table lives here rather than in `assert.ts` because the validator needs `SERIES`,
 * and importing it back the other way would make the two modules depend on each other.
 * Called at import, like the books are.
 */
export function assertDecks(all: Deck[]): void {
  const slugs = new Set<string>();
  const codes = new Set<string>();
  for (const deck of all) {
    if (slugs.has(deck.slug)) throw new Error(`[content] duplicate deck slug "${deck.slug}"`);
    slugs.add(deck.slug);
    if (codes.has(deck.code)) throw new Error(`[content] duplicate deck code "${deck.code}"`);
    codes.add(deck.code);
    if (!DECK_SLUG.test(deck.slug)) fail(deck, `slug "${deck.slug}" is not a lowercase-dashed id`);
    if (!(deck.series in SERIES)) fail(deck, `unknown series "${deck.series}"`);
    if (!Number.isInteger(deck.minutes) || deck.minutes <= 0) fail(deck, `minutes ${deck.minutes}`);
    if (!Number.isInteger(deck.pageCount) || deck.pageCount <= 0) fail(deck, `pageCount ${deck.pageCount}`);
    if (SERIES[deck.series].priceIdr <= 0) fail(deck, `series "${deck.series}" has no price`);
  }
}

assertDecks(decks);

const bySlug = new Map(decks.map((deck) => [deck.slug, deck]));

const grouped: Record<DeckSeries, Deck[]> = { aie: [], harness: [], modul: [] };
for (const deck of decks) grouped[deck.series].push(deck);

export function deckBySlug(slug: string): Deck | undefined {
  return bySlug.get(slug);
}

export function decksBySeries(series: DeckSeries): Deck[] {
  return grouped[series];
}

export function isDeck(slug: string): boolean {
  return bySlug.has(slug);
}

/** The price a deck is sold for, or `null` when the slug is not a deck at all. */
export function deckPrice(slug: string): number | null {
  const deck = bySlug.get(slug);
  return deck ? SERIES[deck.series].priceIdr : null;
}

/** A `?series=` value off the wire, falling back to the first series when it is stale. */
export function resolveSeries(value: string | undefined): DeckSeries {
  return value === "harness" || value === "modul" ? value : "aie";
}

/** `AIE-01 · LLM dari Dalam`: the code without its `LCK-` prefix, then the title's first clause. */
export function deckSpineLabel(deck: Deck): string {
  return `${deck.code.replace(/^LCK-/, "")} · ${deck.title.split(":")[0].trim()}`;
}
