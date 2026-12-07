"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { MentorPanel } from "@/components/chat/mentor-panel";
import { ShareButton } from "@/components/playground/share-button";
import {
  buildPreviewDocument,
  runJs,
  runPython,
  warmPython,
  type OutputLine,
  type RunResult,
} from "@/lib/playground/engines";
import {
  LANG_LABEL,
  STARTER_LESSONS,
  type LearningLesson,
} from "@/lib/playground/lessons";
import { readShareHash } from "@/lib/playground/share";
import {
  createShellStore,
  isDir,
  readStoreFile,
  restoreStore,
  runShell,
  runShellLine,
  serializeStore,
  SHELL_HOME,
  SHELL_SEED,
  type ShellStore,
} from "@/lib/playground/shell";
import { isPanelLang, type PanelLang } from "@/lib/playground/snippets";
import {
  deleteSnippet,
  recordRun,
  saveSnippet,
} from "@/app/(marketing)/playground/actions";

export interface SavedSnippetItem {
  id: string;
  title: string;
  language: string;
  code: string;
}

export interface FernwayPlaygroundProps {
  lessons: LearningLesson[];
  userId?: string;
  initialSnippets?: SavedSnippetItem[];
  initialLessonId?: string;
  /** "app" fills the signed-in workspace; "public" keeps the marketing studio band. */
  host?: "app" | "public";
  /** `?mentor=1`: open the mentor on arrival, at any width. */
  initialMentorOpen?: boolean;
}

type LangFilter = "all" | PanelLang;
type SortMode = "curriculum" | "lang" | "name";
type DockTab = "console" | "terminal";

interface TerminalEntry {
  id: number;
  kind: "cmd" | "out" | "err" | "sys";
  cwd?: string;
  text: string;
}

interface LabFileEntry {
  path: string;
  name: string;
  lang: PanelLang;
}

const FS_STORAGE_KEY = "lockin.playground.shell.v1";

const LANG_ORDER: PanelLang[] = ["python", "js", "html", "shell"];

const FILTER_CYCLE: LangFilter[] = ["all", "python", "js", "html", "shell"];

const FILTER_LABELS: Record<LangFilter, string> = {
  all: "Semua",
  python: "Python",
  js: "JavaScript",
  html: "HTML",
  shell: "Shell",
};

const SORT_CYCLE: SortMode[] = ["curriculum", "lang", "name"];

const SORT_LABELS: Record<SortMode, string> = {
  curriculum: "Urutan",
  lang: "Bahasa",
  name: "Nama A-Z",
};

/** Fence language handed to the mentor so its code blocks highlight correctly. */
const MENTOR_FENCE_LANG: Record<PanelLang, string> = {
  python: "python",
  js: "javascript",
  html: "html",
  shell: "bash",
};

const QUICK_COMMANDS = [
  "ls -la",
  "pwd",
  "cat harga.csv",
  "python weekly_budget_report.py",
  "help",
  "clear",
];

function inferLangFromName(name: string): PanelLang {
  const lower = name.toLowerCase();
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "js";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  return "shell";
}

function glyphCodeForName(name: string, lang: PanelLang): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv")) return "CSV";
  if (lower.endsWith(".txt") || lower.endsWith(".md")) return "TXT";
  if (lang === "python") return "PY";
  if (lang === "js") return "JS";
  if (lang === "html") return "HTM";
  return "SH";
}

const TEXT_ENCODER = new TextEncoder();

function writeFileToStore(store: ShellStore, path: string, content: string) {
  const bytes = TEXT_ENCODER.encode(content);
  try {
    store.statSync(path);
    store.touchSync(path, { size: 0 });
  } catch {
    store.createFileSync(path, { mode: 0o644, uid: 0, gid: 0 });
  }
  store.writeSync(path, bytes, 0);
}

function listHomeFiles(store: ShellStore): LabFileEntry[] {
  try {
    const names = store.readdirSync(SHELL_HOME);
    const files: LabFileEntry[] = [];
    for (const name of names) {
      if (name === "." || name === "..") continue;
      const fullPath = `${SHELL_HOME}/${name}`;
      try {
        const stat = store.statSync(fullPath);
        if (isDir(stat)) continue;
        files.push({
          path: fullPath,
          name,
          lang: inferLangFromName(name),
        });
      } catch {
        continue;
      }
    }
    return files.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

// A workspace wide enough for two columns starts with the mentor already beside the
// editor; narrower screens open it from the rail instead of covering the code. Read as
// an external store, so the first paint is server-safe and no effect sets state.
const WIDE_QUERY = "(min-width: 64rem)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const getWideSnapshot = () => window.matchMedia(WIDE_QUERY).matches;
const getWideServerSnapshot = () => false;

export function FernwayPlayground({
  lessons,
  userId,
  initialSnippets = [],
  initialLessonId,
  host = "public",
  initialMentorOpen = false,
}: FernwayPlaygroundProps) {
  const allLessons = useMemo(
    () => (lessons.length > 0 ? lessons : STARTER_LESSONS),
    [lessons],
  );

  const initialLesson = useMemo(() => {
    if (initialLessonId) {
      const hit = allLessons.find((item) => item.id === initialLessonId);
      if (hit) return hit;
    }
    return allLessons[0];
  }, [allLessons, initialLessonId]);

  const [activeLesson, setActiveLesson] = useState<LearningLesson>(initialLesson);
  const [activeLabPath, setActiveLabPath] = useState<string | null>(null);
  const [lang, setLang] = useState<PanelLang>(initialLesson.lang);
  const [fileName, setFileName] = useState<string>(initialLesson.fileName);
  const [code, setCode] = useState<string>(initialLesson.code);

  // Explorer state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileFilesOpen, setMobileFilesOpen] = useState(false);
  const [filterLang, setFilterLang] = useState<LangFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("curriculum");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("latihan_baru.py");

  // Code Execution & Output
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<OutputLine[]>([]);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [previewDoc, setPreviewDoc] = useState<string>(() =>
    initialLesson.lang === "html" ? buildPreviewDocument(initialLesson.code) : "",
  );
  const [copiedCode, setCopiedCode] = useState(false);

  // Bottom Dock (Console vs Interactive Terminal/Shell) & Fullscreen
  const [dockTab, setDockTab] = useState<DockTab>("console");
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Socratic mentor side panel; shares /api/ai/chat with the playground. `null` means
  // the host default still decides; an explicit open or close wins for the visit.
  const [mentorChoice, setMentorChoice] = useState<boolean | null>(
    initialMentorOpen ? true : null,
  );
  const wideViewport = useSyncExternalStore(
    subscribeWide,
    getWideSnapshot,
    getWideServerSnapshot,
  );
  const aiOpen = mentorChoice ?? (host === "app" && wideViewport);

  // Interactive Shell Store & REPL State
  const [shellStore, setShellStore] = useState<ShellStore | null>(null);
  const [cwd, setCwd] = useState(SHELL_HOME);
  const [labFiles, setLabFiles] = useState<LabFileEntry[]>([]);
  const [termCommand, setTermCommand] = useState("");
  const [termRunning, setTermRunning] = useState(false);
  const [termHistory, setTermHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [termLog, setTermLog] = useState<TerminalEntry[]>([
    {
      id: 1,
      kind: "sys",
      text: "BusyBox WebAssembly siap. Ketik `help`, `ls -la`, atau `python weekly_budget_report.py`.",
    },
  ]);

  // Saved Snippets (when authenticated)
  const [snippets, setSnippets] = useState<SavedSnippetItem[]>(initialSnippets);
  const [savingSnippet, setSavingSnippet] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const lineCounterRef = useRef(2);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const termInputRef = useRef<HTMLInputElement>(null);
  const termScrollRef = useRef<HTMLDivElement>(null);
  const runIdRef = useRef(0);

  const persistStore = useCallback((store: ShellStore) => {
    setLabFiles(listHomeFiles(store));
    try {
      const snapshot = serializeStore(store, SHELL_HOME);
      window.localStorage.setItem(FS_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage quota or private browsing; keep running in memory.
    }
  }, []);

  const syncBufferToHome = useCallback(
    (store: ShellStore, name: string, source: string) => {
      const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "_") || "scratch.txt";
      const path = `${SHELL_HOME}/${safeName}`;
      try {
        writeFileToStore(store, path, source);
        persistStore(store);
      } catch {
        // Ignore invalid target path if directory doesn't exist yet.
      }
      return path;
    },
    [persistStore],
  );

  // Initialize virtual filesystem + check shared code hash on mount
  useEffect(() => {
    let active = true;

    async function init() {
      let initialFiles: Record<string, string> = {
        ...SHELL_SEED,
        [`${SHELL_HOME}/weekly_budget_report.py`]: STARTER_LESSONS[0].code,
      };
      try {
        const raw = window.localStorage.getItem(FS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, string>;
          initialFiles = { ...initialFiles, ...parsed };
        }
      } catch {
        // Ignore malformed cache.
      }

      const store = await restoreStore(initialFiles);
      if (!active) return;
      setShellStore(store);
      setLabFiles(listHomeFiles(store));

      // Check URL hash for shared snippet
      if (window.location.hash) {
        const shared = await readShareHash(window.location.hash);
        if (!active) return;
        if (shared && isPanelLang(shared.lang)) {
          const sharedLang: PanelLang = shared.lang;
          setLang(sharedLang);
          setCode(shared.code);
          const ext =
            sharedLang === "python"
              ? "py"
              : sharedLang === "js"
                ? "js"
                : sharedLang === "html"
                  ? "html"
                  : "sh";
          const nextName = `shared_${sharedLang}.${ext}`;
          setFileName(nextName);
          setActiveLabPath(null);
          setActiveLesson({
            id: "shared-snippet",
            fileName: nextName,
            title: "Kode dari Tautan Berbagi",
            bookSlug: "starter",
            bookTitle: "Tautan Berbagi",
            chapterTitle: "Eksperimen Bebas",
            goal: "Uji, modifikasi, dan jalankan kode yang dibagikan langsung di browser.",
            lang: sharedLang,
            code: shared.code,
            badge: LANG_LABEL[sharedLang],
            order: 0,
          });
          if (sharedLang === "html") {
            setPreviewDoc(buildPreviewDocument(shared.code));
          }
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  // Pre-warm Pyodide when Python is visible
  useEffect(() => {
    if (lang === "python") {
      warmPython();
    }
  }, [lang]);

  // Listen to HTML sandbox iframe console messages
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (
        previewFrameRef.current?.contentWindow &&
        event.source !== previewFrameRef.current.contentWindow
      ) {
        return;
      }
      const raw = event.data as { __lockin?: unknown; level?: unknown; text?: unknown } | null;
      if (!raw || raw.__lockin !== true || typeof raw.text !== "string") return;
      const level = typeof raw.level === "string" ? raw.level : "log";
      if (level === "ready") return;
      setLines((prev) => [
        ...prev,
        {
          level: level === "error" || level === "warn" ? "err" : "out",
          text: raw.text as string,
        },
      ]);
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Auto-scroll terminal log when new lines arrive
  useEffect(() => {
    if (dockTab === "terminal" && termScrollRef.current) {
      termScrollRef.current.scrollTop = termScrollRef.current.scrollHeight;
    }
  }, [termLog, dockTab]);

  // Lock background scroll & pause global Lenis when editor is in Fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const winWithLenis = window as unknown as {
      __lenis?: { stop?: () => void; start?: () => void };
    };
    winWithLenis.__lenis?.stop?.();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      winWithLenis.__lenis?.start?.();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  // Escape closes the mentor panel; while fullscreen, that key stays with the editor.
  useEffect(() => {
    if (!aiOpen || isFullscreen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMentorChoice(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aiOpen, isFullscreen]);

  const filteredLessons = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = allLessons.filter((lesson) => {
      if (filterLang !== "all" && lesson.lang !== filterLang) return false;
      if (!query) return true;
      return (
        lesson.fileName.toLowerCase().includes(query) ||
        lesson.title.toLowerCase().includes(query) ||
        lesson.bookTitle.toLowerCase().includes(query) ||
        lesson.chapterTitle.toLowerCase().includes(query)
      );
    });

    const sorted = [...filtered];
    if (sortMode === "lang") {
      sorted.sort((a, b) => {
        const diff = LANG_ORDER.indexOf(a.lang) - LANG_ORDER.indexOf(b.lang);
        return diff !== 0 ? diff : a.order - b.order;
      });
    } else if (sortMode === "name") {
      sorted.sort((a, b) => a.fileName.localeCompare(b.fileName));
    } else {
      sorted.sort((a, b) => a.order - b.order);
    }
    return sorted;
  }, [allLessons, filterLang, searchQuery, sortMode]);

  const lineNumbers = useMemo(() => {
    const total = Math.max(1, code.split("\n").length);
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }, [code]);

  const loadLesson = useCallback(
    (lesson: LearningLesson) => {
      setActiveLesson(lesson);
      setActiveLabPath(null);
      setLang(lesson.lang);
      setFileName(lesson.fileName);
      setCode(lesson.code);
      setLines([]);
      setLastResult(null);
      setSaveMessage(null);
      setMobileFilesOpen(false);
      if (lesson.lang === "html") {
        setPreviewDoc(buildPreviewDocument(lesson.code));
      }
      if (shellStore) {
        syncBufferToHome(shellStore, lesson.fileName, lesson.code);
      }
    },
    [shellStore, syncBufferToHome],
  );

  const loadLabFile = useCallback(
    (entry: LabFileEntry) => {
      if (!shellStore) return;
      const text = readStoreFile(shellStore, entry.path);
      if (text === null) return;
      setActiveLabPath(entry.path);
      setLang(entry.lang);
      setFileName(entry.name);
      setCode(text);
      setLines([]);
      setLastResult(null);
      setSaveMessage(null);
      setMobileFilesOpen(false);
      if (entry.lang === "html") {
        setPreviewDoc(buildPreviewDocument(text));
      }
      setActiveLesson({
        id: `lab-${entry.name}`,
        fileName: entry.name,
        title: `File Lab: ${entry.name}`,
        bookSlug: "starter",
        bookTitle: "File Lab (/home/student)",
        chapterTitle: entry.path,
        goal: `Edit file virtual di ${entry.path} atau inspeksi langsung lewat Terminal / Shell.`,
        lang: entry.lang,
        code: text,
        badge: glyphCodeForName(entry.name, entry.lang),
        order: 0,
      });
    },
    [shellStore],
  );

  function handleLanguagePick(nextLang: PanelLang) {
    if (nextLang === lang) return;
    const matchingStarter =
      allLessons.find((item) => item.lang === nextLang) ??
      STARTER_LESSONS.find((item) => item.lang === nextLang) ??
      STARTER_LESSONS[0];
    loadLesson(matchingStarter);
  }

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      if (activeLabPath && shellStore) {
        try {
          writeFileToStore(shellStore, activeLabPath, nextCode);
          persistStore(shellStore);
        } catch {
          // Ignore if file path missing
        }
      }
    },
    [activeLabPath, persistStore, shellStore],
  );

  const ensureStore = useCallback(async (): Promise<ShellStore> => {
    if (shellStore) return shellStore;
    const created = await createShellStore({
      ...SHELL_SEED,
      [`${SHELL_HOME}/${fileName}`]: code,
    });
    setShellStore(created);
    persistStore(created);
    return created;
  }, [code, fileName, persistStore, shellStore]);

  const executeCode = useCallback(async () => {
    if (running) return;
    const token = ++runIdRef.current;
    setRunning(true);
    setDockTab("console");
    setDockCollapsed(false);
    setLines([]);
    setLastResult(null);

    const store = await ensureStore();
    syncBufferToHome(store, fileName, code);

    const pushLine = (line: OutputLine) => {
      if (runIdRef.current !== token) return;
      setLines((prev) => [...prev, line]);
    };

    const started = performance.now();

    if (lang === "html") {
      const nextDoc = buildPreviewDocument(code);
      setPreviewDoc(nextDoc);
      const htmlResult: RunResult = {
        stdout: "Pratinjau HTML diperbarui.",
        stderr: "",
        exitCode: 0,
        ms: Math.round(performance.now() - started),
      };
      setLines([{ level: "out", text: "Pratinjau HTML/CSS aktif di panel kanan." }]);
      setLastResult(htmlResult);
      setRunning(false);
      if (userId) {
        void recordRun({ language: "html", ok: true, errorKind: null, durationMs: htmlResult.ms });
      }
      return;
    }

    let result: RunResult;
    if (lang === "js") {
      result = await runJs(code, pushLine);
    } else if (lang === "python") {
      result = await runPython(code, pushLine);
    } else {
      const shellOutcome = await runShell(code, {
        store,
        cwd,
        onLine: pushLine,
      });
      setCwd(shellOutcome.cwdAfter);
      persistStore(store);
      result = shellOutcome;
    }

    if (runIdRef.current !== token) return;

    // Fallback: if engine returned stdout/stderr without streaming lines
    setLines((prev) => {
      if (prev.length > 0) return prev;
      const next: OutputLine[] = [];
      if (result.stdout) next.push({ level: "out", text: result.stdout.trimEnd() });
      if (result.stderr) next.push({ level: "err", text: result.stderr.trimEnd() });
      if (next.length === 0 && result.exitCode === 0) {
        next.push({ level: "out", text: "(Program selesai tanpa output teks)" });
      }
      return next;
    });

    setLastResult(result);
    setRunning(false);

    if (userId) {
      void recordRun({
        language: lang,
        ok: result.exitCode === 0,
        errorKind: result.exitCode === 0 ? null : "runtime",
        durationMs: result.ms,
      });
    }
  }, [code, cwd, ensureStore, fileName, lang, persistStore, running, syncBufferToHome, userId]);

  async function executeTerminalCommand(rawCommand: string) {
    const trimmed = rawCommand.trim();
    if (!trimmed || termRunning) return;

    setDockTab("terminal");
    setDockCollapsed(false);
    setTermCommand("");
    setHistoryIndex(-1);
    setTermHistory((prev) => (prev[0] === trimmed ? prev : [trimmed, ...prev.slice(0, 39)]));

    if (trimmed === "clear") {
      setTermLog([
        {
          id: lineCounterRef.current++,
          kind: "sys",
          text: "Layar terminal dibersihkan. Ketik `help` untuk daftar perintah cepat.",
        },
      ]);
      return;
    }

    const pushEntry = (kind: TerminalEntry["kind"], text: string, promptCwd?: string) => {
      setTermLog((prev) => [
        ...prev,
        { id: lineCounterRef.current++, kind, text, cwd: promptCwd },
      ]);
    };

    pushEntry("cmd", trimmed, cwd);

    if (trimmed === "help") {
      pushEntry(
        "sys",
        [
          "Perintah belajar yang tersedia:",
          "  ls -la                 Lihat isi folder kerja",
          "  pwd                    Cek direktori aktif saat ini",
          "  cat <nama_file>        Baca isi file di sandbox",
          "  python <file.py>       Jalankan file Python memakai Pyodide",
          "  node <file.js>         Jalankan file JavaScript di sandbox",
          "  mkdir <folder>         Buat folder baru",
          "  clear                  Bersihkan layar terminal",
        ].join("\n"),
      );
      return;
    }

    setTermRunning(true);
    const store = await ensureStore();
    syncBufferToHome(store, fileName, code);

    const outcome = await runShellLine(trimmed, { fs: store, cwd });
    setCwd(outcome.cwdAfter);
    persistStore(store);

    if (outcome.stdout) {
      pushEntry("out", outcome.stdout.replace(/\n$/, ""));
    }
    if (outcome.stderr) {
      pushEntry("err", outcome.stderr.replace(/\n$/, ""));
    }
    setTermRunning(false);
  }

  function handleCreateFile(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newFileName.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
    if (!cleaned) return;
    const inferredLang = inferLangFromName(cleaned);
    const starterByLang: Record<PanelLang, string> = {
      python: `# ${cleaned}\nprint("Halo dari ${cleaned}")\n`,
      js: `// ${cleaned}\nconsole.log("Halo dari ${cleaned}");\n`,
      html: `<!-- ${cleaned} -->\n<h2>Catatan Baru</h2>\n<p>Mulai tulis HTML di sini.</p>\n`,
      shell: `# ${cleaned}\npwd\nls -la\n`,
    };
    const nextCode = starterByLang[inferredLang];
    if (shellStore) {
      const path = syncBufferToHome(shellStore, cleaned, nextCode);
      setActiveLabPath(path);
    }
    setLang(inferredLang);
    setFileName(cleaned);
    setCode(nextCode);
    setLines([]);
    setLastResult(null);
    setNewFileOpen(false);
    setMobileFilesOpen(false);
    setActiveLesson({
      id: `custom-${cleaned}`,
      fileName: cleaned,
      title: cleaned,
      bookSlug: "starter",
      bookTitle: "File Lab (/home/student)",
      chapterTitle: `${SHELL_HOME}/${cleaned}`,
      goal: `File baru siap dipakai di editor dan Terminal (${SHELL_HOME}/${cleaned}).`,
      lang: inferredLang,
      code: nextCode,
      badge: glyphCodeForName(cleaned, inferredLang),
      order: 0,
    });
  }

  async function handleResetSandbox() {
    const freshStore = await createShellStore({
      ...SHELL_SEED,
      [`${SHELL_HOME}/weekly_budget_report.py`]: STARTER_LESSONS[0].code,
    });
    setShellStore(freshStore);
    setCwd(SHELL_HOME);
    persistStore(freshStore);
    loadLesson(initialLesson);
    setTermLog([
      {
        id: lineCounterRef.current++,
        kind: "sys",
        text: "Sandbox direset ke kondisi awal.",
      },
    ]);
  }

  async function handleSaveSnippet() {
    if (!userId || savingSnippet || !code.trim()) return;
    setSavingSnippet(true);
    setSaveMessage(null);
    const res = await saveSnippet({
      title: fileName || activeLesson.title,
      language: lang,
      code,
    });
    setSavingSnippet(false);
    if (res.ok && res.snippet) {
      setSnippets((prev) => [
        { id: res.snippet!.id, title: res.snippet!.title, language: lang, code },
        ...prev,
      ]);
      setSaveMessage("Tersimpan ke daftar snippet.");
    } else {
      setSaveMessage(res.reason ?? "Gagal menyimpan snippet.");
    }
  }

  async function handleDeleteSnippet(id: string) {
    const res = await deleteSnippet({ id });
    if (res.ok) {
      setSnippets((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  }

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void executeCode();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      handleCodeChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  }

  function handleTerminalKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void executeTerminalCommand(termCommand);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (termHistory.length === 0) return;
      const nextIdx = Math.min(historyIndex + 1, termHistory.length - 1);
      setHistoryIndex(nextIdx);
      setTermCommand(termHistory[nextIdx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setTermCommand("");
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setTermCommand(termHistory[nextIdx]);
      }
    }
  }

  const activeFilterIdx = FILTER_CYCLE.indexOf(filterLang);
  const nextFilter = FILTER_CYCLE[(activeFilterIdx + 1) % FILTER_CYCLE.length];
  const activeSortIdx = SORT_CYCLE.indexOf(sortMode);
  const nextSort = SORT_CYCLE[(activeSortIdx + 1) % SORT_CYCLE.length];

  const studioNode = (
    <div
      className={`fw-app ${host === "app" ? "is-app " : ""}${sidebarOpen ? "" : "is-collapsed"} ${mobileFilesOpen ? "is-drawer-open" : ""} ${isFullscreen ? "is-fullscreen" : ""} ${aiOpen ? "is-ai-open" : ""}`}
      data-testid="fernway-playground"
      data-lenis-prevent
    >
      {/* Leftmost Icon Rail */}
      <nav className="fw-rail" aria-label="Navigasi Studio Belajar">
        <div className="fw-rail__mark" title="LOCK.IN Study Studio">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2.9 20 7.4v9.2L12 21.1 4 16.6V7.4z" />
            <path d="M8.4 10.3 12 13.6l3.6-3.3" />
          </svg>
        </div>

        <button
          type="button"
          className={`fw-rail__btn ${sidebarOpen ? "is-selected" : ""}`}
          onClick={() => {
            setSidebarOpen((prev) => !prev);
            setMobileFilesOpen((prev) => !prev);
          }}
          aria-label="Toggle daftar materi dan file"
          title="Materi & File"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <path d="M9.5 4.5v15" />
          </svg>
        </button>

        <button
          type="button"
          className="fw-rail__btn"
          onClick={() => {
            setSidebarOpen(true);
            setMobileFilesOpen(true);
            setSearchOpen(true);
          }}
          aria-label="Cari materi belajar"
          title="Cari materi"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.4 4.4" />
          </svg>
        </button>

        <button
          type="button"
          className={`fw-rail__btn ${dockTab === "terminal" && !dockCollapsed ? "is-selected" : ""}`}
          onClick={() => {
            setDockTab("terminal");
            setDockCollapsed(false);
            setTimeout(() => termInputRef.current?.focus(), 60);
          }}
          aria-label="Buka Terminal dan Shell"
          title="Terminal / Shell"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </button>

        <button
          type="button"
          className={`fw-rail__btn ${aiOpen ? "is-selected" : ""}`}
          onClick={() => setMentorChoice(!aiOpen)}
          aria-pressed={aiOpen}
          aria-label="Buka panel Mentor AI Socratic"
          title="Mentor AI Socratic"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>

        <button
          type="button"
          className={`fw-rail__btn ${isFullscreen ? "is-selected" : ""}`}
          onClick={() => setIsFullscreen((prev) => !prev)}
          aria-label={isFullscreen ? "Keluar layar penuh" : "Buka editor layar penuh"}
          title={isFullscreen ? "Keluar Fullscreen (Esc)" : "Fullscreen Editor"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {isFullscreen ? (
              <>
                <polyline points="4 14 10 14 10 20" />
                <polyline points="20 10 14 10 14 4" />
                <line x1="14" y1="10" x2="21" y2="3" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </>
            ) : (
              <>
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1="21" y1="3" x2="14" y2="10" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </>
            )}
          </svg>
        </button>

        <div className="fw-rail__spacer" />

        <button
          type="button"
          className="fw-rail__btn"
          onClick={() => void handleResetSandbox()}
          aria-label="Reset sandbox ke kondisi awal"
          title="Reset Sandbox"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <div className="fw-avatar" title={userId ? "Akun Belajar Aktif" : "Mode Belajar Tamu"}>
          {userId ? "IN" : "LP"}
        </div>
      </nav>

      {/* Mobile backdrop for explorer */}
      {mobileFilesOpen ? (
        <button
          type="button"
          className="fw-backdrop"
          aria-label="Tutup panel materi"
          onClick={() => setMobileFilesOpen(false)}
        />
      ) : null}

      {/* Left Panel: Learning Modules + Virtual Lab Files */}
      <aside className="fw-files" aria-label="Materi dan File Lab">
        <div className="fw-files__head">
          <h2 className="fw-files__title">Materi &amp; File</h2>
          <button
            type="button"
            className="fw-icon-btn"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Cari materi"
            aria-expanded={searchOpen}
            title="Cari materi"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.4 4.4" />
            </svg>
          </button>
          <button
            type="button"
            className="fw-icon-btn"
            onClick={() => setNewFileOpen((prev) => !prev)}
            aria-label="Buat file belajar baru"
            aria-expanded={newFileOpen}
            title="Buat file baru"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5.2v13.6" />
              <path d="M5.2 12h13.6" />
            </svg>
          </button>
          <button
            type="button"
            className="fw-icon-btn fw-mobile-close"
            onClick={() => setMobileFilesOpen(false)}
            aria-label="Tutup panel"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Filter & Sort Controls (Fernway pattern) */}
        <div className="fw-files__tools">
          <button
            type="button"
            className={`fw-chip ${filterLang !== "all" ? "is-active" : ""}`}
            onClick={() => setFilterLang(nextFilter)}
            title={`Ganti filter bahasa (berikutnya: ${FILTER_LABELS[nextFilter]})`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="3 5 21 5 14 13 14 19 10 21 10 13 3 5" />
            </svg>
            <span>{filterLang === "all" ? "Filter" : `Filter: ${FILTER_LABELS[filterLang]}`}</span>
          </button>

          <button
            type="button"
            className="fw-chip"
            onClick={() => setSortMode(nextSort)}
            title={`Ubah urutan (berikutnya: ${SORT_LABELS[nextSort]})`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m3 16 4 4 4-4" />
              <path d="M7 20V4" />
              <path d="m21 8-4-4-4 4" />
              <path d="M17 4v16" />
            </svg>
            <span>{SORT_LABELS[sortMode]}</span>
          </button>
        </div>

        {searchOpen ? (
          <div className="fw-search-box">
            <input
              type="search"
              className="fw-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik, file, atau bab..."
              aria-label="Kata kunci materi"
            />
          </div>
        ) : null}

        {newFileOpen ? (
          <form className="fw-newfile-form" onSubmit={handleCreateFile}>
            <input
              type="text"
              className="fw-search-input"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="nama_file.py / .js / .html / .sh"
              aria-label="Nama file baru"
            />
            <button type="submit" className="fw-btn-mini">
              Buat
            </button>
          </form>
        ) : null}

        <div className="fw-file-list" data-lenis-prevent>
          <div className="fw-section-label">
            <span>Modul Belajar</span>
            <span className="fw-section-count">{filteredLessons.length}</span>
          </div>

          {filteredLessons.length === 0 ? (
            <p className="fw-empty-list">Tidak ada modul yang cocok. Coba ubah filter.</p>
          ) : (
            filteredLessons.map((lesson) => {
              const isActive = !activeLabPath && activeLesson.id === lesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className={`fw-file ${isActive ? "is-active" : ""}`}
                  onClick={() => loadLesson(lesson)}
                >
                  <span className={`fw-thumb fw-thumb--${lesson.lang}`} aria-hidden="true">
                    {glyphCodeForName(lesson.fileName, lesson.lang)}
                  </span>
                  <span className="fw-file__meta">
                    <span className="fw-file__name">{lesson.fileName}</span>
                    <span className="fw-file__sub">{lesson.title}</span>
                  </span>
                  <span className="fw-badge">{lesson.badge}</span>
                </button>
              );
            })
          )}

          {/* Virtual Lab Files inside BusyBox Shell */}
          <div className="fw-section-label fw-section-label--spaced">
            <span>File di Shell ({SHELL_HOME})</span>
            <span className="fw-section-count">{labFiles.length}</span>
          </div>

          {labFiles.map((entry) => {
            const isActive = activeLabPath === entry.path;
            return (
              <button
                key={entry.path}
                type="button"
                className={`fw-file ${isActive ? "is-active" : ""}`}
                onClick={() => loadLabFile(entry)}
              >
                <span className={`fw-thumb fw-thumb--${entry.lang}`} aria-hidden="true">
                  {glyphCodeForName(entry.name, entry.lang)}
                </span>
                <span className="fw-file__meta">
                  <span className="fw-file__name">{entry.name}</span>
                  <span className="fw-file__sub">{SHELL_HOME}</span>
                </span>
                <span className="fw-badge">Lab</span>
              </button>
            );
          })}

          {snippets.length > 0 ? (
            <>
              <div className="fw-section-label fw-section-label--spaced">
                <span>Snippet Tersimpan</span>
                <span className="fw-section-count">{snippets.length}</span>
              </div>
              {snippets.map((snip) => {
                const snipLang = isPanelLang(snip.language) ? snip.language : "python";
                return (
                  <div key={snip.id} className="fw-snippet-row">
                    <button
                      type="button"
                      className="fw-file"
                      onClick={() =>
                        loadLesson({
                          id: `snip-${snip.id}`,
                          fileName: snip.title,
                          title: snip.title,
                          bookSlug: "starter",
                          bookTitle: "Snippet Saya",
                          chapterTitle: "Catatan Pribadi",
                          goal: "Snippet tersimpan di akun LOCK.IN milikmu.",
                          lang: snipLang,
                          code: snip.code,
                          badge: LANG_LABEL[snipLang],
                          order: 0,
                        })
                      }
                    >
                      <span className={`fw-thumb fw-thumb--${snipLang}`} aria-hidden="true">
                        {glyphCodeForName(snip.title, snipLang)}
                      </span>
                      <span className="fw-file__meta">
                        <span className="fw-file__name">{snip.title}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="fw-snippet-del"
                      onClick={() => void handleDeleteSnippet(snip.id)}
                      aria-label={`Hapus snippet ${snip.title}`}
                      title="Hapus"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </>
          ) : null}
        </div>
      </aside>

      {/* Main Editor + Console/Terminal Card */}
      <main className="fw-editor" aria-label="Editor dan Console Belajar">
        {/* Learning Objective Context Bar */}
        <div className="fw-goal-strip">
          <div className="fw-goal-strip__left">
            <span className="fw-track-pill">{activeLesson.bookTitle}</span>
            <p className="fw-goal-text">
              <strong>Tujuan:</strong> {activeLesson.goal}
            </p>
          </div>
          <button
            type="button"
            className="fw-ai-link"
            aria-pressed={aiOpen}
            onClick={() => setMentorChoice(!aiOpen)}
          >
            {aiOpen ? "Sembunyikan Mentor" : <>Tanya Mentor AI &rarr;</>}
          </button>
        </div>

        {/* Editor Toolbar with Language Choices & Run */}
        <header className="fw-editor-bar">
          <div className="fw-editor-bar__file">
            <button
              type="button"
              className="fw-icon-btn fw-mobile-files-btn"
              onClick={() => setMobileFilesOpen(true)}
              aria-label="Buka daftar materi"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="14" y2="17" />
              </svg>
            </button>
            <span className={`fw-thumb fw-thumb--${lang}`} aria-hidden="true">
              {glyphCodeForName(fileName, lang)}
            </span>
            <h3 className="fw-editor-title">{fileName}</h3>
          </div>

          {/* Language Selector (Explicit choice of languages) */}
          <div className="fw-lang-switch" role="tablist" aria-label="Pilih bahasa pemrograman">
            {LANG_ORDER.map((itemLang) => (
              <button
                key={itemLang}
                type="button"
                role="tab"
                aria-selected={lang === itemLang}
                className={`fw-lang-pill ${lang === itemLang ? "is-active" : ""}`}
                onClick={() => handleLanguagePick(itemLang)}
              >
                {LANG_LABEL[itemLang]}
              </button>
            ))}
          </div>

          <div className="fw-bar-actions">
            <button
              type="button"
              className="fw-run-btn"
              onClick={() => void executeCode()}
              disabled={running}
              aria-busy={running}
              title="Jalankan kode (Ctrl/Cmd + Enter)"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 5.2c0-.9 1-1.45 1.78-.98l10.6 6.8c.7.45.7 1.51 0 1.96l-10.6 6.8c-.78.47-1.78-.08-1.78-.98V5.2z" />
              </svg>
              <span>{running ? "Menjalankan..." : "Run"}</span>
            </button>

            <button
              type="button"
              className={`fw-chip fw-fullscreen-btn ${isFullscreen ? "is-active" : ""}`}
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-pressed={isFullscreen}
              title={isFullscreen ? "Keluar layar penuh (Esc)" : "Perluas editor ke layar penuh"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {isFullscreen ? (
                  <>
                    <polyline points="4 14 10 14 10 20" />
                    <polyline points="20 10 14 10 14 4" />
                    <line x1="14" y1="10" x2="21" y2="3" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </>
                ) : (
                  <>
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </>
                )}
              </svg>
              <span>{isFullscreen ? "Keluar Fullscreen" : "Fullscreen"}</span>
            </button>

            {userId ? (
              <button
                type="button"
                className="fw-chip fw-chip--compact"
                onClick={() => void handleSaveSnippet()}
                disabled={savingSnippet}
                title="Simpan kode ini ke akunmu"
              >
                {savingSnippet ? "Menyimpan..." : "Simpan"}
              </button>
            ) : null}

            <button
              type="button"
              className="fw-icon-btn"
              onClick={() => void handleCopyCode()}
              aria-label="Salin kode"
              title={copiedCode ? "Tersalin" : "Salin kode"}
            >
              {copiedCode ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2F6F63" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="fw-icon-btn"
              onClick={() => loadLesson(activeLesson)}
              aria-label="Kembalikan kode materi ke awal"
              title="Reset kode materi"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <div className="fw-share-wrap">
              <ShareButton lang={lang} code={code} />
            </div>
          </div>
        </header>

        {saveMessage ? (
          <div className="fw-save-banner" role="status">
            {saveMessage}
          </div>
        ) : null}

        {/* Code Pane (+ Live Preview for HTML) */}
        <div className={`fw-work-split ${lang === "html" ? "has-preview" : ""}`}>
          <div className="fw-code-pane">
            <div ref={gutterRef} className="fw-gutter" aria-hidden="true">
              {lineNumbers.map((num) => (
                <div key={num} className="fw-ln">
                  {num}
                </div>
              ))}
            </div>
            <textarea
              ref={editorRef}
              className="fw-textarea"
              data-lenis-prevent
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={(e) => {
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-label={`Editor kode ${fileName}`}
            />
          </div>

          {lang === "html" ? (
            <section className="fw-preview-pane" aria-label="Pratinjau HTML Langsung">
              <div className="fw-preview-pane__head">
                <span>Pratinjau Langsung</span>
                <span className="fw-preview-badge">Sandbox HTML</span>
              </div>
              <iframe
                ref={previewFrameRef}
                title="Pratinjau HTML"
                sandbox="allow-scripts"
                srcDoc={previewDoc}
                className="fw-preview-frame"
              />
            </section>
          ) : null}
        </div>

        {/* Bottom Dock: Console Output & Interactive Terminal / Shell */}
        <section
          className={`fw-console ${dockCollapsed ? "is-collapsed" : ""}`}
          aria-label="Console dan Terminal Belajar"
        >
          <div className="fw-console-bar">
            <div className="fw-dock-tabs" role="tablist" aria-label="Mode output bawah">
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === "console"}
                className={`fw-dock-tab ${dockTab === "console" ? "is-active" : ""}`}
                onClick={() => {
                  setDockTab("console");
                  setDockCollapsed(false);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <path d="m7 10 3 2.5L7 15" />
                  <path d="M12 15h5" />
                </svg>
                <span>Console</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={dockTab === "terminal"}
                className={`fw-dock-tab ${dockTab === "terminal" ? "is-active" : ""}`}
                onClick={() => {
                  setDockTab("terminal");
                  setDockCollapsed(false);
                  setTimeout(() => termInputRef.current?.focus(), 40);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="4 17 10 11 4 5" />
                  <line x1="12" y1="19" x2="20" y2="19" />
                </svg>
                <span>Terminal / Shell</span>
              </button>
            </div>

            <div className="fw-console-actions">
              {dockTab === "console" && lastResult ? (
                <span className={`fw-status-pill ${lastResult.exitCode === 0 ? "is-ok" : "is-err"}`}>
                  exit {lastResult.exitCode} · {Math.round(lastResult.ms)} ms
                </span>
              ) : null}

              {dockTab === "terminal" ? (
                <span className="fw-status-pill is-ok">{cwd}</span>
              ) : null}

              <button
                type="button"
                className="fw-icon-btn"
                onClick={() => {
                  if (dockTab === "console") {
                    setLines([]);
                    setLastResult(null);
                  } else {
                    setTermLog([
                      {
                        id: lineCounterRef.current++,
                        kind: "sys",
                        text: "Terminal dibersihkan.",
                      },
                    ]);
                  }
                }}
                aria-label="Bersihkan output"
                title="Bersihkan output"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M6 6l1 14h10l1-14" />
                </svg>
              </button>

              <button
                type="button"
                className="fw-icon-btn"
                onClick={() => setDockCollapsed((prev) => !prev)}
                aria-label={dockCollapsed ? "Perluas console" : "Kecilkan console"}
                aria-expanded={!dockCollapsed}
                title={dockCollapsed ? "Perluas panel" : "Ciutkan panel"}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {dockCollapsed ? <polyline points="18 15 12 9 6 15" /> : <polyline points="6 9 12 15 18 9" />}
                </svg>
              </button>
            </div>
          </div>

          {!dockCollapsed ? (
            dockTab === "console" ? (
              <div className="fw-console-body" data-lenis-prevent role="log" aria-live="polite">
                {lines.length === 0 ? (
                  <p className="fw-console-empty">
                    Tekan <strong>Run</strong> (atau <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Enter</kbd>) untuk menjalankan kode <code>{fileName}</code>. File aktif juga disinkronkan ke <code>{SHELL_HOME}</code> untuk dicoba di tab <strong>Terminal / Shell</strong>.
                  </p>
                ) : (
                  <div className="fw-console-lines">
                    {lines.map((line, index) => (
                      <div key={index} className={`fw-out-row fw-out-row--${line.level}`}>
                        <span className="fw-out-glyph" aria-hidden="true">
                          {line.level === "err" ? "!" : "›"}
                        </span>
                        <pre className="fw-out-text">{line.text}</pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="fw-terminal-body">
                <div className="fw-quick-cmds" aria-label="Contoh perintah shell">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      className="fw-quick-cmd"
                      onClick={() => void executeTerminalCommand(cmd)}
                    >
                      {cmd}
                    </button>
                  ))}
                </div>

                <div ref={termScrollRef} className="fw-term-log" data-lenis-prevent role="log" aria-live="polite">
                  {termLog.map((entry) => (
                    <div key={entry.id} className={`fw-term-entry fw-term-entry--${entry.kind}`}>
                      {entry.kind === "cmd" ? (
                        <span className="fw-term-prompt-echo">
                          student@lockin:{entry.cwd ?? cwd}$ {entry.text}
                        </span>
                      ) : (
                        <pre className="fw-out-text">{entry.text}</pre>
                      )}
                    </div>
                  ))}
                </div>

                <form
                  className="fw-term-input-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void executeTerminalCommand(termCommand);
                  }}
                >
                  <label htmlFor="fw-shell-prompt" className="fw-term-prompt">
                    student@lockin:{cwd}$
                  </label>
                  <input
                    id="fw-shell-prompt"
                    ref={termInputRef}
                    type="text"
                    className="fw-term-input"
                    value={termCommand}
                    onChange={(e) => setTermCommand(e.target.value)}
                    onKeyDown={handleTerminalKeyDown}
                    placeholder={termRunning ? "Menjalankan perintah..." : "Ketik perintah shell lalu Enter..."}
                    disabled={termRunning}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                  />
                  <button
                    type="submit"
                    className="fw-btn-mini"
                    disabled={termRunning || !termCommand.trim()}
                  >
                    Kirim
                  </button>
                </form>
              </div>
            )
          ) : null}
        </section>
      </main>

      {aiOpen ? (
        <>
          <MentorPanel
            lesson={{
              bookSlug: activeLesson.bookSlug,
              bookTitle: activeLesson.bookTitle,
              chapterTitle: activeLesson.chapterTitle,
              goal: activeLesson.goal,
            }}
            code={{
              label: `${fileName} · ${LANG_LABEL[lang]}`,
              language: MENTOR_FENCE_LANG[lang],
              code,
            }}
            onClose={() => setMentorChoice(false)}
          />
          <button
            type="button"
            className="fw-ai-backdrop"
            aria-label="Tutup panel mentor"
            onClick={() => setMentorChoice(false)}
          />
        </>
      ) : null}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(
      <div className="fw-fullscreen-portal" data-lenis-prevent>
        {studioNode}
      </div>,
      document.body,
    );
  }

  return studioNode;
}
