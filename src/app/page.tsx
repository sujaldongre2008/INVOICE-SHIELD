export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="panel w-full max-w-xl p-8 text-center shadow-2xl shadow-black/40">
        <p className="mb-3 font-mono text-xs font-medium tracking-widest text-accent uppercase">
          Team NOVATRIX · HLT-SEC-42
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-ink-primary sm:text-5xl">
          InvoiceShield
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-secondary">
          Inspect suspicious invoices &amp; phishing links before you pay.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-medium">
          <span
            className="rounded-full px-3 py-1"
            style={{
              backgroundColor: "var(--risk-high-bg)",
              border: "1px solid var(--risk-high-border)",
              color: "var(--risk-high)",
            }}
          >
            High concern
          </span>
          <span
            className="rounded-full px-3 py-1"
            style={{
              backgroundColor: "var(--risk-medium-bg)",
              border: "1px solid var(--risk-medium-border)",
              color: "var(--risk-medium)",
            }}
          >
            Medium concern
          </span>
          <span
            className="rounded-full px-3 py-1"
            style={{
              backgroundColor: "var(--risk-low-bg)",
              border: "1px solid var(--risk-low-border)",
              color: "var(--risk-low)",
            }}
          >
            Low concern
          </span>
        </div>

        <p className="mt-6 font-mono text-xs text-ink-muted">
          Phase 03 security dark theme active
        </p>
      </div>
    </main>
  );
}
