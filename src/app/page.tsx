export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <p className="mb-3 text-xs font-semibold tracking-widest text-blue-400 uppercase">
        Team NOVATRIX · HLT-SEC-42
      </p>
      <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
        InvoiceShield
      </h1>
      <p className="mt-4 max-w-xl text-base text-slate-400">
        Inspect suspicious invoices &amp; phishing links before you pay.
      </p>
      <span className="mt-6 rounded-full border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs text-slate-300">
        Phase 01 scaffold ready
      </span>
    </main>
  );
}
