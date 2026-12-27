import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  InfoIcon,
  LinkIcon,
  LockIcon,
  SeverityBadge,
  buttonClassName,
} from "@/components/ui";

const FEATURE_STRIP = [
  {
    icon: AlertTriangleIcon,
    title: "Bank diversion checks",
    description:
      "Flags wire/ACH account switches, 24-hour threats, and anti-callback pressure tactics.",
  },
  {
    icon: CheckCircleIcon,
    title: "Quoted message proof",
    description:
      "Every AI-cited phrase passes a verbatim Quote Gate — unverified quotes are dropped.",
  },
  {
    icon: LinkIcon,
    title: "Defanged URL inspection",
    description:
      "Parses links statically (hxxp://, [.]) without ever opening or fetching untrusted sites.",
  },
  {
    icon: InfoIcon,
    title: "Clear blind spots",
    description:
      "Explicitly labels what could not be verified, like missing SPF/DKIM/DMARC headers.",
  },
];

export function LandingHero() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-20">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left column — copy & CTAs */}
        <div className="lg:col-span-7">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
            Email and payment fraud inspection for small businesses
          </p>

          <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-ink-primary sm:text-5xl lg:text-[3.4rem]">
            Inspect suspicious invoices before a single dollar moves.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            Paste a questionable email, supplier notice, or payment link.
            InvoiceShield pairs server-side AI reasoning with transparent
            rule-based checks so you can see exact evidence, what could not be
            verified, and safe next steps.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/scan"
              className={buttonClassName({ variant: "primary", size: "lg" })}
            >
              <span>Scan a Message</span>
              <ArrowRightIcon width={16} height={16} />
            </Link>
            <a
              href="#sample-cases"
              className={buttonClassName({ variant: "secondary", size: "lg" })}
            >
              Try Sample Cases
            </a>
          </div>

          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <LockIcon width={12} height={12} />
              No automatic link opening
            </span>
            <span aria-hidden="true">·</span>
            <span>Server-side analysis</span>
            <span aria-hidden="true">·</span>
            <span>PDF audit export</span>
          </p>
        </div>

        {/* Right column — layered architectural visual card */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-border-strong bg-surface p-5 shadow-2xl shadow-black/50 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-blue-500/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            />

            <div className="relative space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Live Triage Preview
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                    Northstar Supplies · #INV-88412
                  </p>
                </div>
                <SeverityBadge level="high" />
              </div>

              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                <p className="font-mono text-[11px] text-red-300">
                  [1] Bank detail change · Verified verbatim
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-100/90">
                  &ldquo;all wire transfers and ACH payments must be redirected
                  immediately to our new beneficiary account below.&rdquo;
                </p>
              </div>

              <div className="rounded-xl border border-border-subtle bg-canvas/80 p-3">
                <p className="font-mono text-[11px] text-ink-muted">
                  Defanged link (never opened)
                </p>
                <p className="mt-1 break-all font-mono text-xs text-amber-300">
                  hxxp://pay-northstar[.]billing-verify[.]xyz/invoice/88412
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-elevated/80 px-3 py-2 text-xs">
                <span className="text-ink-secondary">SPF / DKIM / DMARC</span>
                <span className="rounded bg-slate-500/20 px-2 py-0.5 font-medium text-slate-300">
                  Not verifiable (no .eml)
                </span>
              </div>

              <div className="pt-2">
                <p className="text-xs font-medium text-ink-primary">
                  Built for owners, bookkeepers, and shop managers
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Separates quoted message evidence and static link inspections
                  from AI risk explanations so every decision stays grounded in
                  fact.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4-column feature strip */}
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURE_STRIP.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="panel flex flex-col gap-2.5 p-5 transition-colors hover:border-border-strong"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-blue-400">
              <Icon width={17} height={17} />
            </span>
            <h2 className="text-sm font-semibold text-ink-primary">{title}</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
