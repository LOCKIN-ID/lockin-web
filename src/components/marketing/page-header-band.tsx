import type { ReactNode } from "react";

interface PageHeaderBandProps {
  title: ReactNode;
  subtitle: string;
}

/**
 * Shared dotted-paper top header band matching `/books`.
 */
export function PageHeaderBand({ title, subtitle }: PageHeaderBandProps) {
  return (
    <section className="page-header-band">
      <div className="container">
        <header className="page-header-inner" data-reveal="up">
          <h1 className="page-header-title">{title}</h1>
          <p className="page-header-subtitle">{subtitle}</p>
        </header>
      </div>
    </section>
  );
}
