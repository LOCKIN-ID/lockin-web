"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/books", label: "Books" },
  { href: "/admin/quests", label: "Quests" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/email", label: "Email" },
  { href: "/admin/tickets", label: "Tickets" },
  { href: "/admin/help", label: "Help Articles" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin Navigation"
      style={{ display: "flex", gap: "var(--space-xs)", alignItems: "center", flexWrap: "wrap" }}
    >
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="chip"
          aria-current={
            pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))
              ? "page"
              : undefined
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
