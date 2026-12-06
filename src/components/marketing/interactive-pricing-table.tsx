"use client";

import { Fragment, useActionState, useState } from "react";
import type { Plan } from "@/content/plans";
import { PRICING_MATRIX, PRICELIST_PLANS } from "@/content/plans";
import { createCheckout } from "@/app/(marketing)/pricing/actions";
import { idleState } from "@/lib/validation";
import { priceLabel } from "@/lib/format";

interface Props {
  plans?: Plan[];
}

export function InteractivePricingTable({ plans = PRICELIST_PLANS }: Props) {
  const [state, action, pending] = useActionState(createCheckout, idleState);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const categories = ["all", ...PRICING_MATRIX.map((m) => m.category)];

  const filteredMatrix =
    activeCategory === "all"
      ? PRICING_MATRIX
      : PRICING_MATRIX.filter((m) => m.category === activeCategory);

  return (
    <div style={{ display: "grid", gap: "var(--space-lg)" }} data-reveal="plate">
      {/* Category Filter Pills */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--space-xs)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {categories.map((cat) => {
          const isSelected = activeCategory === cat;
          const label = cat === "all" ? "Semua" : cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className="chip"
              style={{
                cursor: "pointer",
                background: isSelected ? "var(--color-forest)" : "var(--color-paper-2)",
                color: isSelected ? "var(--color-paper)" : "var(--color-ink-2)",
                borderColor: isSelected ? "var(--color-forest)" : "var(--color-rule)",
                fontWeight: isSelected ? 700 : 500,
                transition: "all var(--dur-micro) var(--ease-out)",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Clean Single-Table Pricing Comparison */}
      <div
        className="panel"
        style={{
          background: "var(--color-paper-3)",
          border: "1px solid var(--color-rule)",
          borderRadius: "var(--radius-card)",
          overflow: "hidden",
          boxShadow: "var(--shadow-card)",
        }}
      >
        <div className="tbl__scroll" style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              minWidth: "780px",
              tableLayout: "fixed",
              borderCollapse: "collapse",
              fontSize: "var(--text-sm)",
            }}
          >
            <colgroup>
              <col style={{ width: "26%" }} />
              {plans.map((plan) => (
                <col key={plan.id} style={{ width: `${74 / plans.length}%` }} />
              ))}
            </colgroup>

            <thead>
              <tr>
                <th
                  scope="col"
                  style={{
                    padding: "var(--space-lg)",
                    textAlign: "left",
                    verticalAlign: "middle",
                    background: "var(--color-paper-3)",
                    borderBottom: "1px solid var(--color-rule)",
                  }}
                >
                  <div style={{ fontSize: "var(--text-md)", fontWeight: 800, color: "var(--color-ink)" }}>
                    Perbandingan Paket
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 500,
                      color: "var(--color-muted)",
                      marginTop: "4px",
                      lineHeight: 1.45,
                    }}
                  >
                    Pilih akses yang sesuai kebutuhan belajar Anda.
                  </div>
                </th>

                {plans.map((plan) => {
                  const isFeatured = plan.id === "bundle" || plan.featured;

                  return (
                    <th
                      key={plan.id}
                      scope="col"
                      style={{
                        padding: "var(--space-lg) var(--space-md)",
                        textAlign: "center",
                        verticalAlign: "top",
                        background: isFeatured
                          ? "color-mix(in oklab, var(--color-accent) 9%, var(--color-paper-3))"
                          : "var(--color-paper-3)",
                        borderBottom: "1px solid var(--color-rule)",
                        borderLeft: "1px solid var(--color-rule)",
                      }}
                    >
                      <div style={{ display: "grid", gap: "8px", justifyItems: "center" }}>
                        {/* Fixed-height badge slot so every title, price, and button aligns horizontally */}
                        <div style={{ height: "22px", display: "flex", alignItems: "center" }}>
                          {isFeatured && plan.badge ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "2px 10px",
                                borderRadius: "999px",
                                background: "var(--color-accent)",
                                color: "var(--color-accent-ink)",
                                lineHeight: 1.4,
                              }}
                            >
                              {plan.badge}
                            </span>
                          ) : null}
                        </div>

                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: "var(--text-sm)",
                            color: "var(--color-ink)",
                            minHeight: "20px",
                          }}
                        >
                          {plan.title}
                        </div>

                        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: "4px", flexWrap: "wrap" }}>
                          <span
                            className="num"
                            style={{
                              fontFamily: "var(--font-display)",
                              fontSize: "var(--text-xl)",
                              fontWeight: 900,
                              color: "var(--color-ink)",
                            }}
                          >
                            {priceLabel(plan.priceIdr)}
                          </span>
                          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-muted)" }}>
                            / {plan.period}
                          </span>
                        </div>

                        <form action={action} style={{ width: "100%", marginTop: "6px" }}>
                          <input type="hidden" name="planId" value={plan.id} />
                          <button
                            type="submit"
                            className={isFeatured ? "btn btn--sm" : "btn btn--quiet btn--sm"}
                            disabled={pending}
                            aria-busy={pending}
                            style={{ width: "100%", justifyContent: "center" }}
                          >
                            {plan.cta}
                          </button>
                        </form>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {filteredMatrix.map((catGroup) => (
                <Fragment key={catGroup.category}>
                  <tr>
                    <th
                      colSpan={plans.length + 1}
                      scope="colgroup"
                      style={{
                        padding: "10px var(--space-lg)",
                        textAlign: "left",
                        background: "var(--color-paper-2)",
                        fontWeight: 700,
                        fontSize: "var(--text-xs)",
                        color: "var(--color-forest)",
                        borderTop: "1px solid var(--color-rule)",
                        borderBottom: "1px solid var(--color-rule)",
                      }}
                    >
                      {catGroup.category}
                    </th>
                  </tr>

                  {catGroup.features.map((feat) => (
                    <tr
                      key={feat.name}
                      style={{
                        borderBottom: "1px solid var(--color-rule)",
                      }}
                    >
                      <td
                        style={{
                          padding: "12px var(--space-lg)",
                          fontWeight: 600,
                          color: "var(--color-ink)",
                        }}
                      >
                        {feat.name}
                      </td>

                      {plans.map((plan) => {
                        const isFeatured = plan.id === "bundle" || plan.featured;
                        const val = feat.values[plan.id];

                        return (
                          <td
                            key={plan.id}
                            style={{
                              padding: "12px var(--space-md)",
                              textAlign: "center",
                              verticalAlign: "middle",
                              background: isFeatured
                                ? "color-mix(in oklab, var(--color-accent) 6%, var(--color-paper-3))"
                                : "transparent",
                              borderLeft: "1px solid var(--color-rule)",
                            }}
                          >
                            {val === true ? (
                              <span style={{ color: "var(--color-forest)", fontWeight: 800, fontSize: "var(--text-md)" }}>
                                ✓
                              </span>
                            ) : val === false || val === undefined ? (
                              <span style={{ color: "var(--color-muted)" }}>—</span>
                            ) : (
                              <span style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-ink)" }}>
                                {val}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {state.message ? (
        <p className="field__help" data-tone="error" role="status" style={{ margin: 0 }}>
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
