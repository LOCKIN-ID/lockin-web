import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import "./app-dashboard.css";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { levelForXp } from "@/lib/gamification/xp";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await currentUser();
  if (!session) {
    redirect("/login");
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    select: { xp: true, streakCurrent: true },
  });

  const level = levelForXp(profile?.xp ?? 0);

  return (
    <AppShell user={session.user} profile={profile} level={level}>
      {children}
    </AppShell>
  );
}
