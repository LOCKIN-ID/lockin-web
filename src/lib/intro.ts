/**
 * The landing curtain plays once per browser tab.
 *
 * `sessionStorage` carries exactly that lifetime: a new tab has none, a reload or a
 * return to `/` in the same tab keeps it, closing the tab drops it again. It is
 * deliberately not a cookie: a cookie is shared by every tab in the browser session,
 * so an opened tab would never see the curtain.
 *
 * Because the server cannot read a tab, the inline script in `app/layout.tsx` reads
 * this key before the first paint and puts `INTRO_SEEN_CLASS` on `<html>`; the CSS in
 * `globals.css` then paints the revealed chamber instead of the dark stage. React
 * adopts the same value through `useIntroSeen`, and the class is dropped once adopted.
 */
export const INTRO_SEEN_KEY = "lockin_intro_seen";
export const INTRO_SEEN_CLASS = "intro-seen";

/**
 * Runs before first paint, so it must stay dependency-free and side-effect-only.
 * `sessionStorage` throws in some privacy modes, hence the guard.
 */
export const INTRO_PRE_PAINT_SCRIPT =
  `try{if(sessionStorage.getItem(${JSON.stringify(INTRO_SEEN_KEY)})==='1'){document.documentElement.classList.add(${JSON.stringify(INTRO_SEEN_CLASS)})}}catch(e){}`;

let claimedInThisDocument = false;
const listeners = new Set<() => void>();

export function subscribeIntroSeen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function introSeenSnapshot(): boolean {
  if (claimedInThisDocument) return true;
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** The server and the hydration pass render the curtain: that is what they can know. */
export function introSeenServerSnapshot(): boolean {
  return false;
}

/**
 * Claims the tab once the curtain has finished. Storage may be unavailable, so the
 * in-memory claim is what the current document reads; the write only carries the
 * claim to the next page load in this tab.
 */
export function markIntroSeen() {
  claimedInThisDocument = true;
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // Private mode: the tab keeps the claim for this document and replays next load.
  }
  for (const listener of listeners) listener();
}