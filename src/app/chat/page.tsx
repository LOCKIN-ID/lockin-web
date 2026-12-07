import { redirect } from "next/navigation";

import { currentUser } from "@/lib/auth";

/**
 * `/chat` used to be a page of its own; the mentor now lives inside the playground.
 * Old links and bookmarks keep working: a reader lands on the studio with the mentor
 * open, a guest on the public playground where the AI teaser sits.
 */
export default async function ChatRedirectPage() {
  let session = null;
  try {
    session = await currentUser();
  } catch {
    // Guest, or the auth backend is unreachable: the public page is the safe landing.
  }

  redirect(session ? "/app/playground?mentor=1" : "/playground#mentor");
}