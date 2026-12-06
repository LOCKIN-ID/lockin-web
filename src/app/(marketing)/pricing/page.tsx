import type { Metadata } from "next";

import { PRICELIST_PLANS } from "@/content/plans";
import { InteractivePricingTable } from "@/components/marketing/interactive-pricing-table";
import { PageHeaderBand } from "@/components/marketing/page-header-band";

import "./pricing.css";

/**
 * `/pricing`: the three plans, the comparison, and the two facts a buyer needs before
 * clicking: what the period is, and what happens if they change their mind.
 *
 * The actions are real: each plan row posts to `createCheckout`, which prices the order
 * server-side and lands the reader on the pay page. A reader who is not signed in is sent
 * to sign in and comes straight back here.
 */

export const metadata: Metadata = {
  title: "Pricing | LOCK.IN",
  description:
    "Beginner is free. Pro is Rp49.000 for 30 days. Lifetime is Rp399.000 once, and every later edition of the same titles lands in your library.",
};

export default function PricingPage() {
  return (
    <>
      <PageHeaderBand
        title={
          <>
            Daftar Paket &amp; <span className="highlight-mint">Pricelist</span>
          </>
        }
        subtitle="Transparansi investasi belajar: bandingkan modul, kuota AI, dan paket hemat."
      />

      <section className="section" style={{ paddingTop: "var(--space-xl)" }}>
        <div className="container">
          <InteractivePricingTable plans={PRICELIST_PLANS} />
        </div>
      </section>
    </>
  );
}
