"use client";

import React, { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, HelpCircle, Minus, Plus, Search, X } from "lucide-react";
import { motionTransitions } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface FAQItem {
  id: string;
  question: string;
  answer: React.ReactNode;
  category?: string;
  badge?: string;
  icon?: React.ReactNode;
  /** Optional plain-text corpus indexed by search when `answer` is rich JSX. */
  searchText?: string;
}

export interface FAQProps {
  /** List of FAQ items */
  items: FAQItem[];
  /** Allow multiple items to be expanded simultaneously */
  allowMultiple?: boolean;
  /** Initial open item IDs (uncontrolled) */
  defaultOpen?: string[] | string;
  /** Explicit open item IDs (controlled) */
  openIds?: string[];
  /** Callback fired when open items change */
  onOpenChange?: (ids: string[]) => void;
  /** Visual indicator icon style: chevron or plus-minus */
  iconStyle?: "chevron" | "plus-minus" | "custom";
  /** Custom open/closed icon renderer */
  renderIcon?: (isOpen: boolean) => React.ReactNode;
  /** Enable search filter bar */
  searchable?: boolean;
  /** Placeholder text for search bar */
  searchPlaceholder?: string;
  /** Enable category filter tabs */
  showCategories?: boolean;
  /** Card visual layout presentation: single card container or separated individual cards */
  variant?: "unified" | "separated";
  /** Additional container styling */
  className?: string;
}

export const FAQ: React.FC<FAQProps> = ({
  items = [],
  allowMultiple = false,
  defaultOpen,
  openIds: controlledOpenIds,
  onOpenChange,
  iconStyle = "chevron",
  renderIcon,
  searchable = false,
  searchPlaceholder = "Cari pertanyaan atau topik bantuan...",
  showCategories = false,
  variant = "unified",
  className,
}) => {
  const reduceMotion = useReducedMotion() ?? false;
  const defaultInitial = defaultOpen
    ? Array.isArray(defaultOpen)
      ? defaultOpen
      : [defaultOpen]
    : [];

  const [internalOpenIds, setInternalOpenIds] = useState<string[]>(defaultInitial);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const baseId = useId();

  const isControlled = controlledOpenIds !== undefined;
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const categories = useMemo(() => {
    if (!showCategories) return [];
    const cats = new Set<string>();
    items.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return cats.size > 0 ? ["Semua", ...Array.from(cats)] : [];
  }, [items, showCategories]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchCategory =
        selectedCategory === "Semua" || item.category === selectedCategory;
      const matchSearch =
        !trimmedQuery ||
        item.question.toLowerCase().includes(trimmedQuery) ||
        (item.category && item.category.toLowerCase().includes(trimmedQuery)) ||
        (item.badge && item.badge.toLowerCase().includes(trimmedQuery)) ||
        (item.searchText && item.searchText.toLowerCase().includes(trimmedQuery)) ||
        (typeof item.answer === "string" &&
          item.answer.toLowerCase().includes(trimmedQuery));
      return matchCategory && matchSearch;
    });
  }, [items, selectedCategory, trimmedQuery]);

  // While actively searching (and uncontrolled), auto-reveal the first matching answer so results are immediately visible.
  const activeOpenIds = useMemo(() => {
    if (isControlled) return controlledOpenIds;
    if (trimmedQuery.length >= 2 && filteredItems.length > 0) {
      const matchHasAlreadyOpen = filteredItems.some((item) =>
        internalOpenIds.includes(item.id),
      );
      if (!matchHasAlreadyOpen) {
        return [filteredItems[0].id];
      }
    }
    return internalOpenIds;
  }, [controlledOpenIds, filteredItems, internalOpenIds, isControlled, trimmedQuery]);

  const handleSearchChange = (nextValue: string) => {
    setSearchQuery(nextValue);
    if (nextValue.trim().length > 0 && selectedCategory !== "Semua") {
      setSelectedCategory("Semua");
    }
  };

  const toggleItem = (id: string) => {
    let nextIds: string[];
    if (allowMultiple) {
      nextIds = activeOpenIds.includes(id)
        ? activeOpenIds.filter((item) => item !== id)
        : [...activeOpenIds, id];
    } else {
      nextIds = activeOpenIds.includes(id) ? [] : [id];
    }

    if (!isControlled) {
      setInternalOpenIds(nextIds);
    }
    onOpenChange?.(nextIds);
  };

  const indicatorTransition = reduceMotion
    ? { duration: 0.05 }
    : motionTransitions.springSnappy;

  const panelTransition = reduceMotion
    ? { duration: 0.05 }
    : motionTransitions.springGentle;

  const renderItemIndicator = (isOpen: boolean) => {
    if (renderIcon) {
      return renderIcon(isOpen);
    }

    if (iconStyle === "plus-minus") {
      return (
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={indicatorTransition}
          className="shrink-0 text-[var(--color-forest)] transition-colors"
        >
          {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </motion.div>
      );
    }

    return (
      <motion.div
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={indicatorTransition}
        className="shrink-0 text-[var(--color-forest)] transition-colors"
      >
        <ChevronDown className="h-4 w-4" />
      </motion.div>
    );
  };

  return (
    <div className={cn("mx-auto w-full max-w-4xl space-y-4", className)}>
      {searchable && (
        <div className="space-y-2">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--color-forest)]"
              aria-hidden="true"
            />
            <input
              id={`${baseId}-search`}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="min-h-[46px] w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-3)] pl-10 pr-12 text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] shadow-xs transition-colors focus:border-[var(--color-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)]/30 sm:text-sm"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Hapus pencarian"
                className="absolute right-1.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {trimmedQuery.length > 0 && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-2)]"
              role="status"
              aria-live="polite"
            >
              <span>
                Menampilkan <strong>{filteredItems.length}</strong> dari {items.length} panduan untuk{" "}
                <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>
              </span>
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="cursor-pointer font-semibold text-[var(--color-forest)] underline underline-offset-4 hover:text-[var(--color-ink)]"
              >
                Reset pencarian
              </button>
            </div>
          )}
        </div>
      )}

      {showCategories && categories.length > 1 && (
        <div
          className="flex flex-wrap items-center gap-2 pb-1"
          role="tablist"
          aria-label="Filter kategori bantuan"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "min-h-[40px] cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]",
                  active
                    ? "border border-[var(--color-forest)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-xs"
                    : "border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--color-forest)] hover:text-[var(--color-ink)]",
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-3)] p-8 text-center">
          <HelpCircle
            className="mx-auto mb-2 h-6 w-6 text-[var(--color-forest)] opacity-85"
            aria-hidden="true"
          />
          <p className="m-0 text-sm text-[var(--color-ink-2)]">
            Tidak ada pertanyaan atau panduan yang cocok dengan &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
        </div>
      ) : variant === "separated" ? (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isOpen = activeOpenIds.includes(item.id);
            const contentId = `${baseId}-content-${item.id}`;
            const headerId = `${baseId}-header-${item.id}`;

            return (
              <div
                key={item.id}
                className={cn(
                  "overflow-hidden rounded-xl border transition-all duration-200",
                  isOpen
                    ? "border-[var(--color-forest)] bg-[var(--color-paper-3)] shadow-[var(--shadow-raised)]"
                    : "border-[var(--color-rule)] bg-[var(--color-paper-3)] hover:border-[var(--color-forest)]",
                )}
              >
                <button
                  id={headerId}
                  type="button"
                  data-faq-trigger
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={contentId}
                  className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)] sm:p-5"
                >
                  <div className="flex items-center gap-3 pr-4">
                    {item.icon && (
                      <span className="shrink-0 text-[var(--color-forest)] transition-colors">
                        {item.icon}
                      </span>
                    )}
                    <div>
                      <div className="font-display text-sm font-bold text-[var(--color-ink)] sm:text-base">
                        {item.question}
                      </div>
                      {item.badge && (
                        <span className="mt-1 inline-block rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-0.5 text-[11px] font-bold leading-snug text-[var(--color-forest)]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {renderItemIndicator(isOpen)}
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={contentId}
                      role="region"
                      aria-labelledby={headerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={panelTransition}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] px-4 pb-4 pt-3 text-sm leading-relaxed text-[var(--color-ink-2)] sm:px-5 sm:pb-5">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[var(--color-rule)] overflow-hidden rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-3)] shadow-[var(--shadow-card)]">
          {filteredItems.map((item) => {
            const isOpen = activeOpenIds.includes(item.id);
            const contentId = `${baseId}-content-${item.id}`;
            const headerId = `${baseId}-header-${item.id}`;

            return (
              <div key={item.id} className="transition-colors">
                <button
                  id={headerId}
                  type="button"
                  data-faq-trigger
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={contentId}
                  className="group flex min-h-[54px] w-full cursor-pointer items-center justify-between p-4 text-left text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)] sm:p-5"
                >
                  <div className="flex items-center gap-3 pr-4">
                    {item.icon && (
                      <span className="shrink-0 text-[var(--color-forest)] transition-colors">
                        {item.icon}
                      </span>
                    )}
                    <div>
                      <div className="font-display text-sm font-bold text-[var(--color-ink)] sm:text-base">
                        {item.question}
                      </div>
                      {item.badge && (
                        <span className="mt-1 inline-block rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-0.5 text-[11px] font-bold leading-snug text-[var(--color-forest)]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {renderItemIndicator(isOpen)}
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={contentId}
                      role="region"
                      aria-labelledby={headerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={panelTransition}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-1 text-sm leading-relaxed text-[var(--color-ink-2)] sm:px-5 sm:pb-5">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
