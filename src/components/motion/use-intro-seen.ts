"use client";

import { useSyncExternalStore } from "react";

import {
  introSeenServerSnapshot,
  introSeenSnapshot,
  subscribeIntroSeen,
} from "@/lib/intro";

/**
 * Whether this tab already showed the landing curtain.
 *
 * `useSyncExternalStore` keeps hydration honest: the server snapshot (`false`) is the
 * curtain the HTML was rendered with, and React swaps in the real value straight after
 * hydration without a mismatch warning. A client-side render (a navigation back to
 * `/`) reads the tab directly, so the curtain never flashes on a return trip.
 */
export function useIntroSeen(): boolean {
  return useSyncExternalStore(subscribeIntroSeen, introSeenSnapshot, introSeenServerSnapshot);
}