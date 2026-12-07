# Design: LOCK.IN app workspace, clean and compelling

Date: 2026-12-06
Status: awaiting owner approval

## Intent

After sign-in the app should read as one quiet workbench: cream paper, hairline rules, one dominant
thing per page, one mint accent moment, and no page hopping between code and the AI mentor.

Three things undercut that today:

1. The dashboard is a dark hero plus a wall of four equal KPI cards, then more cards. Every block has
   the same weight, so nothing leads, and the dark hero is the last dark surface fighting the paper
   chrome.
2. The library shows three books with one byte-identical placeholder cover (`cover-lockin.png`), so the
   shelf reads as three copies of the same object.
3. The code playground and the AI chat are two pages that hand the reader back and forth: the playground
   mentor pane links to `/chat` ("Halaman penuh"), and `/chat` links back to the playground.

## Why

Owner's words: "rombak total, karena saya ingin tampilan yang clean dan simple tapi memikat mata", and
"untuk ai playground harusnya ada di situ bukannya malah pindah page". The value is a workspace that
feels deliberate and keeps the reader in one place while they learn.

## Goals

1. Dashboard: the next action is the page; progress and stats readable in one scan.
2. Library: three books distinguishable at a glance; one primary action each.
3. Playground: the editor is the page, and the Socratic mentor lives in the same page, open by default
   on wide screens.
4. One AI surface: `/chat` stops being a page.

## Non-goals

- No new binary assets (no generated cover images, no stock art, no illustrations).
- No new product features: no new XP sources, no leaderboard changes, no new AI providers.
- No restyling of the marketing pages beyond rewiring the links that pointed at `/chat`, plus one
  owner-approved addition: the guest AI teaser band moves onto the public playground page.

## Anti-goals

- A dashboard that is again N equal cards.
- Invented data: every number on these pages comes from the database or the content modules.
- Losing working behaviour: multi-file editing, Run, console/terminal, save, share, full screen, model
  picker, thread history, code attachment.

## Constraints

- Colour, type, and spacing come from `tokens.css` only; `DESIGN.md` rules hold (uppercase only in the
  display role, one filled primary per view, 36px controls in the app, the declared radius set).
- No colour literal outside tokens: the repo's `design:lint` fails on one.
- Mobile 375px: no horizontal overflow, 44px tap targets, the mentor pane becomes a sheet.
- Every interactive element works. Anything cut from a page is re-homed or deleted, never hidden.
- This Next.js version differs from the documented one; read `node_modules/next/dist/docs/` before
  touching routing, redirects, or search params.

## Approaches considered

1. **Type-led minimum.** Keep the current structure, restyle within the system. Cheapest, but the
   dashboard keeps its card wall, and the result risks the "sterile default" `DESIGN.md` warns about.
2. **Type-led plus one drawn gesture per page (chosen).** Same restraint as 1, plus one deliberate
   visual signature per page, each drawn in code from real content: the level numeral behind the
   dashboard's continue block, the book cover plate on the shelf, the editor filling the viewport on the
   playground, and the mentor pane as that page's right column.
3. **New app posture.** Dashboard as a workbench with an inline editor, an immersive playground without
   app chrome, a two-panel chat console. Most memorable, but the four surfaces stop reading as one
   product, and it carries the most risk.

Chosen: 2. "Clean and simple" comes from one focus and whitespace; "memikat" needs one gesture, and that
gesture can be typography and brand colour rather than invented artwork.

## The design

### Shared

- Chrome unchanged from the previous session: paper sidebar, hairline rules, mint only on the selected
  item, paper top bar with one 60px row.
- Page head: one Archivo Black heading and one line of context. No eyebrow badge, and never the same
  title twice (top bar plus page).
- Accent budget: one filled mint control per page.

### 1. Dashboard `/app`

- **Band A, "Lanjutkan" (the page's focus).** The node from `nextNode()` as the dominant block: an
  eyebrow label, the section title at display size, the book and chapter line, that book's progress bar,
  and one filled primary "Lanjutkan belajar". The reader's level numeral is the gesture: a large Archivo
  numeral in ink over a paper-2 ground, decorative and `aria-hidden`.
- **Band B, stat row.** One hairline row holding three stats with mono figures (streak, XP, sections
  read). No cards, no icon boxes, no invented deltas.
- **Band C, shelf.** The three books as compact cover plates (same plate as the library), each with its
  progress and one action.
- **Band D, quiet list.** Recent XP (real rows, up to 4) and the tool links as text rows in one list.
- **Cut:** the dark hero, the four KPI cards, the tool icon tiles, the separate "Target Berikutnya" card
  (its content becomes band A), and the duplicate "Semua Buku" and "Lihat Badges" buttons.
- **States:** nothing started yet (band A points at the first section of the first book), no XP events
  (band D shows one honest line plus the first action), locked book (its plate shows the lock line and
  "Buka akses" instead of "Baca").

### 2. Library `/app/library`

- **Head:** "My Library" plus one line: how many e-books are open, and the total sections read.
- **Shelf:** the plates in three columns at `>=64rem`, two at `>=40rem`, one below. A plate is a
  code-drawn cover: forest-deep ground, a mono level label, the title in Archivo Black, the chapter and
  section counts, a mint hairline, and the module number as a large numeral. A locked plate uses a paper-2
  ground with ink text.
- **Under each plate:** a progress hairline, one primary action ("Baca" or "Buka akses"), and a quiet
  text link "Detail" to the public page.
- **Cut:** `cover-lockin.png` here (identical for all three books), the 150px image box, the `✓` glyph,
  and the two-button footer.
- **Note:** `public/ebooks/cover-*.png` are byte-identical placeholders. Leave the files in place (the
  reader and the PDF build reference them); the library simply stops using them as art.

### 3. Playground `/app/playground`

- One surface. No dark band, no second title.
- Under the 60px top bar the page fills the viewport: a narrow collapsible "Materi & File" rail, the
  editor with its file tab bar and Run, the console/terminal tabs beneath, and the mentor pane as the
  right column.
- **Mentor pane:** open by default at `>=64rem`, collapsed to an icon rail below that, and a full-height
  sheet at 375px. It keeps the model picker, goal strip, code chip, code attachment, and thread history.
- **Cut from the pane:** the "Halaman penuh" link (its destination no longer exists) and the backdrop on
  wide screens.
- **States:** unsaved edit, running, output, error, starter lesson, and the existing offline-AI message.

### 4. `/chat` stops being a page

- Delete `src/app/(studio)/chat/*` (page and `chat.css`), `src/app/(studio)/layout.tsx`,
  `src/components/chat/socratic-chat-workspace.tsx`, and any module only they use. A reference check runs
  before deletion.
- Keep `src/components/chat/chat-preview.tsx` (the guest teaser) and render it on the public
  `/playground` page for guests only, below the playground preview, so the "AI Chat" nav entry still
  lands on a page that shows the AI. Its sign-in link moves from `/login?next=/chat` to
  `/login?next=/app/playground?mentor=1`.
- Add `src/app/chat/page.tsx` as a redirect: signed in goes to `/app/playground?mentor=1`, a guest goes
  to `/playground`. Old links and bookmarks keep working without a page existing.
- Rewire every `/chat` reference: drop the app-shell "AI Mentor Chat" item (its playground item already
  covers that surface), point the masthead `APP_NAV` entry and the dashboard tool row at the playground,
  and leave the public `PUBLIC_NAV` and `mast.tsx` footer entries labelled "AI Chat" but aimed at
  `/playground`.
- Keep `mentor-panel.tsx`, `mentor-thread.ts`, `mentor-body.tsx`, and `components/agents/*`: the
  playground uses them.
- `?mentor=1` opens the mentor pane on arrival, so nav and dashboard links land with the AI visible.

## Decisions taken after the builder check

1. **One component, two hosts.** `FernwayPlayground` gains a host variant. `host="app"` fills the viewport
   and defaults the mentor pane open; the marketing `/playground` keeps its current band and preview, and
   only loses its `/chat` link. No other marketing surface is restyled.
2. **Band A and entitlements.** `lib/roadmap` is not touched. Band A shows the next node as it comes. When
   that node's book is not open to the reader, the same block renders the locked state: a lock line with
   that book's price from `bookPrice`, and the primary action becomes "Buka akses" pointing at `/pricing`.
   The site's stated job is to sell the e-books, so the upgrade prompt is the honest next action there.
3. **Top bar label vs page heading.** One display-size heading per page, not one instance of the string.
   The app top bar keeps its route label as chrome and the library keeps its `h1`; `ROUTE_TITLES` is
   untouched.
4. **Accent budget.** One filled mint control per page. Dashboard: band A only, the shelf plates are the
   outline variant. Library: the filled primary goes to the plate the reader is already inside (progress
   above zero, most recently updated); every other plate action is outline and "Detail" is a quiet text
   link.
5. **Deep links.** `?book=` is dropped: it only ever fed the deleted page. Old `/chat?book=x` links land
   on the playground.
6. **Thread history.** Stays in memory as today, lost on unmount. No new persistence.
7. **`?mentor=1`.** Opens the mentor sheet over the editor below 64rem and is a no-op at 64rem and above,
   where the pane already starts open. The redirect and the nav links keep the parameter, so a phone
   lands with the mentor visible.

8. **Guest AI surface (owner chose b).** The public nav and the footer keep their "AI Chat" entry, but it
   points at `/playground`. So that the label stays true, the public playground page renders the kept
   `ChatPreview` teaser below the playground preview for guests: a guest who taps "AI Chat" sees the
   mentor teaser with its sign-in call to action. A signed-in reader never sees that band (their
   `/playground` visit shows the studio), and the app nav keeps a single playground entry that opens the
   mentor pane.

## Left to the builder

- Exact spacing and type sizes inside the token scale.
- Whether the level numeral sits behind or beside the continue block, decided by what survives 375px.
- The plate's internal composition (numeral size, rule position).
- Whether the mentor pane is a fixed 380px or a fraction of the viewport.

## Verification

- `npx tsc --noEmit`, `npx eslint` on the touched files, `npm run design:lint` with no new findings.
- `npm run shots` for `/app`, `/app/library`, `/app/playground` at 1440 and 375, reviewed as images.
- Manual: `/chat` redirects for a signed-in reader and for a guest; the mentor pane opens, answers with
  the active file attached, and still lists models; multi-file, Run, console, save, share, and full
  screen still work.
- Manual (guest): `/chat` lands on `/playground`, the AI teaser band is visible, and its sign-in button
  returns to `/app/playground?mentor=1` after login.
