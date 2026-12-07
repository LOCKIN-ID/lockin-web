# LOCK.IN App Workspace Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the four signed-in surfaces one clean, focused look, and move the AI mentor inside the playground, deleting `/chat` as a page.

**Architecture:** Server components keep their existing data queries; only their markup and CSS change. A new shared `BookPlate` component serves both the dashboard shelf and the library, so the plate is described once. The playground keeps one `FernwayPlayground` component with a `host` prop that switches between the app layout (fills the viewport, mentor pane open) and the marketing layout (unchanged). `/chat` becomes a redirect route.

**Tech Stack:** Next.js (App Router, version in `node_modules/next/dist/docs/`), React server components, Tailwind v4 token layer (`src/app/tokens.css`), plain CSS files, Vitest, Prisma.

**Spec:** `docs/superpowers/specs/2026-12-06-app-workspace-redesign-design.md`

## Global Constraints

- Colour, type, spacing, radius from `src/app/tokens.css` only. One colour literal outside tokens fails `npm run design:lint`.
- `DESIGN.md`: uppercase only in the display role; one filled mint primary per view; 36px controls inside the app; declared radius set.
- No em dash in any text written for the repo.
- 375px: no horizontal overflow, 44px tap targets.
- No new dependencies, no new binary assets, no new product features.
- Read `node_modules/next/dist/docs/` before touching routing, redirects, or search params.
- Data on these pages comes from the database or `src/content/*`; nothing invented.

## Review Focus

- A reader whose next node sits in a book they have not bought: band A must show the locked state with the real price, never a crash or a silent "Lanjutkan" into a paywall.
- A reader with zero progress and zero XP events: band A points at the first section, band D shows an honest line, no empty card.
- A guest on `/playground`: the AI teaser band shows, the sign-in button returns to the mentor pane after login.
- A phone at 375px on the playground: the mentor opens as a sheet over the editor, and closing it leaves the editor usable.
- `?mentor=1` on a wide screen: no double-open, no visible flash of a collapsed pane.

---

### Task 1: `BookPlate` shared component

**Files:**
- Create: `src/components/app/book-plate.tsx`
- Modify: `src/app/(app)/app-dashboard.css`

**Interfaces:**
- Produces: `BookPlate({ book, href, unlocked, done, total, price, primary }: BookPlateProps)`, a server-safe component. `book` is a `Book` from `@/content/books`; `href` is the reader URL; `primary` is `true` for exactly one plate per view and renders the filled mint control.

- [ ] **Step 1:** Read `src/content/books` types and `src/app/(app)/app-dashboard.css` `.plate`, `.chip`, `.bar` rules that already exist.
- [ ] **Step 2:** Write the component: a cover plate drawn from tokens (forest-deep ground, mono level label, title in the display face, chapter and section counts, one hairline rule, the book's module number as a large numeral), progress bar, one action (`Baca` or `Buka akses`), and a quiet `Detail` text link to `/books/<slug>`.
- [ ] **Step 3:** Add the `.plate*` rules to `src/app/(app)/app-dashboard.css`.
- [ ] **Step 4:** Verify: `npx tsc --noEmit` passes; `npm run design:lint` reports no new findings.
- [ ] **Step 5:** Commit.

### Task 2: Dashboard `/app`

**Files:**
- Modify: `src/app/(app)/app/page.tsx` (rewrite the JSX, keep the queries)
- Modify: `src/app/(app)/app-dashboard.css` (replace the `.dash-hero`, `.dash-kpi`, `.dash-grid`, `.dash-card` rules with the band rules)

**Interfaces:**
- Consumes: `BookPlate` from Task 1; `levelProgress`, `nextNode`, `accessFor`, `canOpen`, `bookPrice`, `priceLabel`, `books`.
- Produces: nothing other tasks import.

- [ ] **Step 1:** Band A "Lanjutkan": eyebrow `Lanjutkan · <book> · <chapter>`, `h1` the next node title, the section count line, the book progress bar, one filled primary to the reader; the level numeral as a large `aria-hidden` decoration. Locked variant: lock line with `priceLabel(bookPrice(book.slug))` and primary `Buka akses` to `/pricing`. No-progress variant: points at the first section.
- [ ] **Step 2:** Band B: one hairline row, three stats (`streak`, `xp`, `sections read`) with mono figures. Band C: three `BookPlate`s, none filled. Band D: up to four real `xpEvent` rows plus the tool links as text rows, with `/chat` aimed at `/app/playground?mentor=1`.
- [ ] **Step 3:** Delete the dark hero, the four KPI cards, the separate "Target Berikutnya" card, the icon tiles, and the duplicate buttons; delete their now-unused CSS and imports.
- [ ] **Step 4:** Verify: `npx tsc --noEmit`; `npm run lint` on the touched files; `npm run design:lint`; `npm run shots` and read `app-dashboard-1440.png` and `app-dashboard-375.png`.
- [ ] **Step 5:** Commit.

### Task 3: Library `/app/library`

**Files:**
- Modify: `src/app/(app)/app/library/page.tsx`

**Interfaces:**
- Consumes: `BookPlate` (Task 1).
- Produces: nothing.

- [ ] **Step 1:** Head keeps the `h1` and one context line (open e-books, total sections read). No marketing lead copy.
- [ ] **Step 2:** Shelf of three plates through `BookPlate`; the filled primary goes to the plate with progress above zero (most recently updated wins a tie), the rest outline.
- [ ] **Step 3:** Drop the `cover-lockin.png` image, the 150px box, the `✓ Accessible` chip, and the two-button footer. Pick the plate's `total`/`done` from the existing query.
- [ ] **Step 4:** Verify: `npx tsc --noEmit`; `npm run lint`; `npm run design:lint`; `npm run shots` and read `app-library-1440.png`.
- [ ] **Step 5:** Commit.

### Task 4: Playground `host` variant and permanent mentor pane

**Files:**
- Modify: `src/components/playground/fernway-playground.tsx` (props, band, mentor placement, `chatHref` removal)
- Modify: `src/app/(app)/app/playground/app-playground.tsx` (pass `host="app"`, read `?mentor=1`)
- Modify: `src/app/(marketing)/playground/page.tsx` and the marketing page CSS if the public band needs its container back
- Modify: `src/components/chat/mentor-panel.tsx` (drop the "Halaman penuh" link, keep everything else)

**Interfaces:**
- Produces: `FernwayPlayground` prop `host?: "app" | "public"` defaulting to `"public"`; `MentorPanel` loses its `chatHref` prop.

- [ ] **Step 1:** Read `node_modules/next/dist/docs/` on `searchParams` in server and client components for this version.
- [ ] **Step 2:** Add `host`; when `"app"`, the studio fills `min-height: calc(100vh - 60px)`, drops the outer `.container`/band padding, and the mentor pane starts open at `>=64rem`.
- [ ] **Step 3:** Make the mentor a right column at `>=64rem` and a sheet below; `?mentor=1` opens it at any width; remove `chatHref` and the "Halaman penuh" link.
- [ ] **Step 4:** Verify: `npx tsc --noEmit`; `npm run lint`; `npm run design:lint`; `npm run shots` and read `app-playground-1440.png`; manual check of Run, multi-file, save, full screen, and the mentor answering with the active file attached.
- [ ] **Step 5:** Commit.

### Task 5: `/chat` becomes a redirect, and every link follows

**Files:**
- Create: `src/app/chat/page.tsx` (redirect)
- Create: `src/components/chat/chat-preview-gate.tsx` only if the public playground page needs a client wrapper
- Delete: `src/app/(studio)/chat/page.tsx`, `src/app/(studio)/chat/chat.css`, `src/app/(studio)/layout.tsx`, `src/components/chat/socratic-chat-workspace.tsx`
- Modify: `src/app/(marketing)/playground/page.tsx` (guest AI teaser band using the kept `ChatPreview`)
- Modify: `src/components/chat/chat-preview.tsx` (sign-in link to `/login?next=/app/playground?mentor=1`)
- Modify: `src/components/app/app-shell.tsx`, `src/components/marketing/masthead.tsx`, `src/components/marketing/mast.tsx`

**Interfaces:**
- Consumes: nothing from earlier tasks except the redirect target.
- Produces: `/chat` responds with a redirect for both audiences.

- [ ] **Step 1:** Reference check: `rg -n "socratic-chat-workspace|SocraticChatWorkspace|ChatPreview|/chat|\\(studio\\)" src tests scripts` and confirm each hit is handled by this task.
- [ ] **Step 2:** Write the redirect route: signed in to `/app/playground?mentor=1`, guest to `/playground`.
- [ ] **Step 3:** Delete the four files; move `ChatPreview` onto the public playground page for guests only.
- [ ] **Step 4:** Rewire the nav: app shell drops its AI entry, masthead `APP_NAV` and the dashboard row point at the playground, public `PUBLIC_NAV` and the `mast.tsx` footer keep the `AI Chat` label aimed at `/playground`.
- [ ] **Step 5:** Verify: `npx tsc --noEmit`; `npm run lint`; `npm run design:lint`; guest `/chat` lands on `/playground` with the teaser visible; signed-in `/chat` lands on the playground with the mentor open; `npm run shots` for the marketing playground page.
- [ ] **Step 6:** Commit.

### Task 6: Whole-branch verification

- [ ] **Step 1:** `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npm run design:lint` (none may regress; `npm run test` is expected to stay green because no test touches these pages).
- [ ] **Step 2:** `npm run shots`, then read every regenerated image at 1440 and 375.
- [ ] **Step 3:** Walk the five Review Focus cases one by one and record what each showed.
