import type { Metadata } from "next";
import Link from "next/link";

import { HELP_ARTICLES, HELP_CATEGORIES } from "@/content/help";
import { Markdown } from "@/components/marketing/markdown";
import { PageHeaderBand } from "@/components/marketing/page-header-band";
import { FAQ, type FAQItem } from "@/components/ui/faq";

import "./help.css";

export const metadata: Metadata = {
  title: "Help Centre | LOCK.IN",
  description: "Guides, documentation, answers, and support for LOCK.IN e-books and platforms.",
};

const CATEGORY_SYNONYMS: Record<string, string> = {
  "start-here": "mulai awal cara kerja gratis pemula pemrograman belajar jalankan kode",
  account: "akun login masuk daftar sandi password streak sesi profil",
  payments: "bayar pembayaran beli harga rupiah qris bank transfer kupon refund pengembalian dana",
  "books-and-quests": "buku bab playground terminal shell python javascript html kuis quest qr lencana badge xp",
  legal: "privasi data syarat ketentuan lisensi hak cipta",
};

export default function HelpPage() {
  const whatsappUrl = process.env.WHATSAPP_SUPPORT_URL ?? null;

  const categoryMap = new Map(HELP_CATEGORIES.map((c) => [c.slug, c.title]));

  const faqItems: FAQItem[] = HELP_ARTICLES.map((article) => {
    const categoryTitle = categoryMap.get(article.category) ?? article.category;
    const extraSynonyms = CATEGORY_SYNONYMS[article.category] ?? "";
    return {
      id: article.slug,
      question: article.title,
      category: categoryTitle,
      badge: categoryTitle,
      searchText: `${article.summary} ${article.keywords} ${extraSynonyms} ${article.bodyMd}`,
      answer: (
        <div className="space-y-3">
          <p className="m-0 font-medium text-[var(--color-ink)]">{article.summary}</p>
          <div className="prose-help">
            <Markdown md={article.bodyMd} />
          </div>
          <div className="pt-1">
            <Link
              href={`/help/${article.slug}`}
              className="text-xs font-bold text-[var(--color-forest)] underline underline-offset-4 hover:text-[var(--color-ink)]"
            >
              Buka halaman artikel penuh &rarr;
            </Link>
          </div>
        </div>
      ),
    };
  });

  return (
    <>
      <PageHeaderBand
        title={
          <>
            How can we <span className="highlight-mint">help you</span>?
          </>
        }
        subtitle="Guides on payments, account access, browser runtimes, QR codes, and curriculum."
      />

      <div className="section help-page-wrap">
        <div className="container">
          {/* Clean EasyUI Expandable FAQ Accordion */}
          <div>
          <FAQ
            items={faqItems}
            allowMultiple
            searchable
            showCategories
            variant="separated"
            iconStyle="chevron"
            defaultOpen={[HELP_ARTICLES[0]?.slug ?? "what-is-lockin"]}
            searchPlaceholder="Cari jawaban (refund, python, QR code, streak, password)..."
            className="mx-auto max-w-[820px]"
          />
        </div>

        {/* Human Escalation / Ticket Desk */}
        <section className="help-support-split" data-reveal="plate">
          <div className="help-escalation-card">
            <div className="help-escalation-body">
              <div>
                <h3 style={{ fontSize: "var(--text-xl)", margin: 0 }}>
                  Need direct human assistance?
                </h3>
                <p
                  style={{
                    color: "var(--color-ink-2)",
                    fontSize: "var(--text-sm)",
                    margin: "var(--space-xs) 0 0",
                    lineHeight: 1.5,
                  }}
                >
                  When you need personalized help with order receipts, payment verification, or custom inquiries, our team handles tickets directly.
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-xs)" }}>
                <Link href="/contact" className="btn">
                  Open Support Ticket
                </Link>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--quiet"
                  >
                    Chat via WhatsApp
                  </a>
                )}
              </div>
            </div>

            <div className="help-escalation-meta">
              <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--space-sm)" }}>
                <strong>Average reply</strong>
                <span>Under 2 hours</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--space-sm)" }}>
                <strong>Active days</strong>
                <span>Monday to Saturday</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--space-sm)" }}>
                <strong>Resolution rate</strong>
                <span>100% of verified orders</span>
              </div>
            </div>
          </div>
        </section>
        </div>
      </div>
    </>
  );
}
