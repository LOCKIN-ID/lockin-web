"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Flame,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  QrCode,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  X,
  Zap,
} from "lucide-react";

import { Wordmark } from "@/components/brand/logo";
import { signOut } from "@/lib/auth-client";

interface AppShellUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
}

interface AppShellProfile {
  xp?: number | null;
  streakCurrent?: number | null;
}

interface AppShellProps {
  user: AppShellUser;
  profile?: AppShellProfile | null;
  level: number;
  children: ReactNode;
}

const NAV_GROUPS = [
  {
    label: "Belajar",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/app/library", label: "My Library", icon: BookOpen },
      { href: "/app/playground", label: "Code Playground", icon: Terminal },
      // Same route, mentor pane open: the AI lives in the studio, the sidebar keeps one door.
      { href: "/app/playground?mentor=1", label: "AI Mentor", icon: Sparkles },
    ],
  },
  {
    label: "Tantangan & Progres",
    items: [
      { href: "/app/quests", label: "Quests & QR", icon: QrCode },
      { href: "/app/badges", label: "Badges", icon: Award },
      { href: "/app/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/app/rewards", label: "XP Rewards", icon: Gift },
    ],
  },
  {
    label: "Akun & Bantuan",
    items: [
      { href: "/app/tickets", label: "Support Tickets", icon: MessageSquare },
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Array<{ prefix: string; title: string; exact?: boolean }> = [
  { prefix: "/app", title: "Dashboard", exact: true },
  { prefix: "/app/library", title: "My Library" },
  { prefix: "/app/books", title: "Book Reader" },
  { prefix: "/app/playground", title: "Code Playground" },
  { prefix: "/app/quests", title: "Quests & QR" },
  { prefix: "/app/badges", title: "Badges & Milestones" },
  { prefix: "/app/leaderboard", title: "Leaderboard" },
  { prefix: "/app/rewards", title: "XP Rewards" },
  { prefix: "/app/tickets", title: "Support Tickets" },
  { prefix: "/app/settings", title: "Account Settings" },
  { prefix: "/app/upgrade", title: "Checkout & Upgrade" },
];

function isActiveRoute(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getPageTitle(pathname: string) {
  const match = ROUTE_TITLES.find((r) =>
    r.exact ? pathname === r.prefix : pathname.startsWith(r.prefix),
  );
  return match?.title ?? "Workspace";
}

function getInitials(name?: string | null, email?: string | null) {
  const source = (name || email || "L").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppShell({ user, profile, level, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const xp = profile?.xp ?? 0;
  const streak = profile?.streakCurrent ?? 0;
  const initials = getInitials(user.name, user.email);
  const pageTitle = getPageTitle(pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const sidebarContent = (
    <>
      <div className="app-sidebar__brand">
        <Link href="/app" aria-label="LOCK.IN Dashboard">
          <Wordmark height={22} />
        </Link>
        <span className="app-sidebar__tag">Workspace</span>
      </div>

      <div className="app-sidebar__profile">
        <div className="app-sidebar__user">
          <div className="app-sidebar__avatar" aria-hidden="true">
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="app-sidebar__name">{user.name || "Learner"}</div>
            <div className="app-sidebar__email">{user.email}</div>
          </div>
        </div>

        <div className="app-sidebar__stats">
          <div className="app-sidebar__stat">
            <strong>Lv. {level}</strong>
            <span>Level</span>
          </div>
          <div className="app-sidebar__stat">
            <strong>{streak}d</strong>
            <span>Streak</span>
          </div>
          <div className="app-sidebar__stat">
            <strong>{xp}</strong>
            <span>XP</span>
          </div>
        </div>
      </div>

      <nav className="app-sidebar__nav" aria-label="Dashboard navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="app-nav-group">
            <div className="app-nav-group__label">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActiveRoute(pathname, item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`app-nav-link ${active ? "is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}

        {user.role === "admin" ? (
          <div className="app-nav-group">
            <div className="app-nav-group__label">Admin</div>
            <Link
              href="/admin"
              className={`app-nav-link ${pathname.startsWith("/admin") ? "is-active" : ""}`}
            >
              <ShieldCheck size={16} />
              <span>Admin Console</span>
            </Link>
          </div>
        ) : null}
      </nav>

      <div className="app-sidebar__footer">
        <Link href="/books" className="app-nav-link" style={{ fontSize: "12px" }}>
          <BookOpen size={15} />
          <span>Katalog Publik</span>
        </Link>
        <button type="button" onClick={handleSignOut} className="app-sidebar__signout">
          <LogOut size={15} />
          <span>Sign out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      {/* Desktop Fixed Sidebar */}
      <aside className="app-sidebar">{sidebarContent}</aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen ? (
        <div
          className="app-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="app-drawer-panel" aria-label="Mobile workspace navigation">
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "10px 12px 0",
              }}
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--color-ink)",
                  cursor: "pointer",
                  padding: "6px",
                }}
              >
                <X size={20} />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Workspace Column */}
      <div className="app-workspace-col">
        <header className="app-topbar">
          <div className="app-topbar__left">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="app-topbar__menu-btn"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h2 className="app-topbar__title">{pageTitle}</h2>
          </div>

          <div className="app-topbar__right">
            <span className="app-topbar__pill" title="Daily streak">
              <Flame size={13} color="var(--color-forest)" />
              <span>{streak}d</span>
            </span>
            <span className="app-topbar__pill" title="Total XP">
              <Zap size={13} color="var(--color-forest)" />
              <span>{xp} XP</span>
            </span>
            <Link href="/app/playground" className="btn btn--sm hidden sm:inline-flex">
              Playground
            </Link>
          </div>
        </header>

        <main id="main" className="app-main">
          {children}
        </main>
      </div>
    </div>
  );
}
