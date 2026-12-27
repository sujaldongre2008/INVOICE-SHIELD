import type { ReactNode } from "react";

export function PageHeader({
  section,
  title,
  description,
  actions,
}: {
  section: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
      <div className="min-w-0">
        <p className="font-mono text-xs text-ink-muted">
          InvoiceShield <span aria-hidden="true">/</span>{" "}
          <span className="text-ink-secondary">{section}</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </header>
  );
}
