"use client";

import { usePathname } from "next/navigation";
import { TornPaperEdge } from "@/components/brand/torn-paper";

function indexForPath(pathname: string): number {
  if (pathname === "/") return 1;
  let hash = 0;
  for (let i = 0; i < pathname.length; i += 1) {
    hash = (hash * 31 + pathname.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 5;
}

/**
 * Shared torn-paper transition sitting directly above the dark `Mast` footer
 * so every marketing and app endpoint transitions consistently from paper to
 * forest-deep.
 */
export function RouteTornFooterEdge() {
  const pathname = usePathname() ?? "/";
  return <TornPaperEdge variant="paper-to-dark" index={indexForPath(pathname)} />;
}
