import type { ReactNode } from "react";

import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Mast } from "@/components/marketing/mast";
import { Masthead } from "@/components/marketing/masthead";
import { RouteTornFooterEdge } from "@/components/brand/route-torn-footer-edge";

/**
 * Studio chrome: masthead, studio stage, torn paper transition, and footer.
 */
export default async function StudioLayout({ children }: { children: ReactNode }) {
  let session = null;
  let profile = null;

  try {
    session = await currentUser();
    if (session?.user?.id) {
      profile = await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { xp: true, streakCurrent: true },
      });
    }
  } catch {
    // Guest visit or unconfigured DB in edge deployment
  }

  return (
    <>
      <Masthead initialUser={session?.user} initialProfile={profile} />
      <main id="main">{children}</main>
      <RouteTornFooterEdge />
      <Mast />
    </>
  );
}