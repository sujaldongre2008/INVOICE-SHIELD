import Link from "next/link";
import { SAMPLE_MESSAGES } from "@/lib/samples";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  LinkIcon,
  LockIcon,
  ReportIcon,
  ScanIcon,
  SeverityBadge,
  ShieldCheckIcon,
  SparklesIcon,
  buttonClassName,
} from "@/components/ui";

const CAPABILITIES = [
  {
    number: "01",
    icon: ScanIcon,
    title: "Message & invoice fraud scanner",
    description:
      "Combines Gemini AI reasoning with local rule checks to assign Low, Medium, or High concern levels backed by verbatim quote verification and actionable next steps.",
    cta: { label: "Open Scanner", href: "/scan" },
  },
  {
    number: "02",
    icon: LinkIcon,
    title: "Zero-click URL analysis",
    description:
      "Inspect suspicious payment links statically to catch numeric IP hosts, '@' confusion tricks, URL shorteners, and lookalike TLDs — without ever visiting the site.",
    cta: { label: "Open URL Analyzer", href: "/url-analysis" },
  },
  {
    number: "03",
    icon: ReportIcon,
    title: "Audit-ready PDF reporting",
    description:
      "Generate crisp single-case and workspace summary PDFs with optional sender redaction, blind-spot notes, and official CERT-In & cybercrime.gov.in reporting links.",
    cta: { label: "View Reports", href: "/reports" },
  },
  {
    number: "04",
    icon: ShieldCheckIcon,
    title: "Investigation history & database-ready design",
    description:
      "Review, filter, search, and annotate past checks locally in your browser behind a clean repository interface ready for PostgreSQL or Firestore.",
    cta: { label: "Browse History", href: "/history" },
    secondaryCta: { label: "Inspect data settings", href: "/settings" },
  },
];

const LAYER_ONE_POINTS = [
  "Deterministic sender syntax, free-mail & homoglyph lookalike checks",
  "Exact static URL parsing & defanging (hxxp://, [.]) with zero network calls",
  "Local screening for bank diversion, coercion, urgency & unusual fee phrasing",
  "Verbatim Quote Gate confirming every AI-cited quote exists in the submitted text",
];

const LAYER_TWO_POINTS = [
  "Context and impersonation interpretation written in plain, jargon-free English",
  "Explains why detected phrases matter for small business owners and bookkeepers",
  "Suggests practical out-of-band verification steps before any money moves",
  "Always labeled as 'AI opinion' alongside explicit 'What could not be verified' gaps",
];

const SECURITY_BOUNDARIES = [
  {
    title: "Server-only API keys",
    detail:
      "GEMINI_API_KEY is read strictly on the server via request headers and never bundled or exposed to browsers.",
  },
  {
    title: "Defanged links, never auto-opened",
    detail:
      "All extracted URLs are converted to non-clickable hxxp:// and [.] form; our server never fetches submitted links (OWASP SSRF safe).",
  },
  {
    title: "Advisory only, zero autonomous action",
    detail:
      "InvoiceShield never sends emails, moves funds, connects to your inbox via OAuth, or claims unverified senders are guaranteed safe.",
  },
  {
    title: "Stateless AI processing",
    detail:
      "Server requests call Gemini's stateless generateContent endpoint and automatically fall back to Layer 1 offline rules if AI is unavailable.",
  },
];

export function LandingSections() {
  return (
    <div className="mx-auto max-w-6xl space-y-20 px-5 pb-20 sm:px-8">
      {/* Capabilities */}
      <section id="capabilities" className="scroll-mt-24">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wider text-blue-400 uppercase">
            Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Calm, evidence-first triage for billing threats
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
            Built so non-technical owners, shop managers, and bookkeepers can
            spot fake invoices quickly without complex security software.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.number}
                className="panel flex flex-col justify-between gap-5 p-6 transition-colors hover:border-border-strong"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-400">
                      <Icon width={19} height={19} />
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink-primary">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={item.cta.href}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 transition-colors hover:text-blue-300"
                  >
                    <span>{item.cta.label}</span>
                    <ArrowRightIcon width={14} height={14} />
                  </Link>
                  {item.secondaryCta && (
                    <Link
                      href={item.secondaryCta.href}
                      className="text-xs text-ink-muted transition-colors hover:text-ink-secondary"
                    >
                      {item.secondaryCta.label}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works — 2 Layer Comparison */}
      <section id="how-it-works" className="scroll-mt-24">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wider text-blue-400 uppercase">
            How it works
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Why we separate AI opinions from technical checks
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
            1. Paste → 2. Check → 3. Verify. Deterministic offline rules run
            first and can never be overridden or downgraded by an AI response.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="panel border-l-2 border-l-emerald-400/70 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                <CheckCircleIcon width={15} height={15} />
                Layer 1 · Rule-based (Offline)
              </span>
              <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                Factual checks
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Pure TypeScript checks that work even if the AI API is down.
            </p>
            <ul className="mt-4 space-y-2.5">
              {LAYER_ONE_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel border-l-2 border-l-blue-400/70 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-blue-400 uppercase">
                <SparklesIcon width={15} height={15} />
                Layer 2 · Server-side model
              </span>
              <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-300">
                AI opinion
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Gemini API explains context clearly — checked by our Quote Gate.
            </p>
            <ul className="mt-4 space-y-2.5">
              {LAYER_TWO_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Sample Cases */}
      <section id="sample-cases" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-wider text-blue-400 uppercase">
              Sample cases
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
              Test with realistic sample messages
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Safe fictional examples — no live phishing links or real personal
              data.
            </p>
          </div>
          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 transition-colors hover:text-blue-300"
          >
            <span>Open blank scanner</span>
            <ArrowRightIcon width={14} height={14} />
          </Link>
        </div>

        <div className="mt-6 space-y-3">
          {SAMPLE_MESSAGES.map((sample) => (
            <div
              key={sample.id}
              className="panel flex flex-col justify-between gap-4 p-5 transition-colors hover:border-border-strong sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <SeverityBadge level={sample.expectedConcern} />
                  <span className="truncate font-mono text-xs text-ink-muted">
                    {sample.sender}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-ink-primary sm:text-base">
                  {sample.label}
                </h3>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {sample.description}
                </p>
              </div>
              <Link
                href={`/scan?sample=${sample.id}`}
                className={buttonClassName({
                  variant: "secondary",
                  size: "sm",
                  className: "shrink-0 self-start sm:self-center",
                })}
              >
                Load in Scanner
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Security Boundaries */}
      <section id="security" className="scroll-mt-24">
        <div className="panel-elevated p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
              <LockIcon width={18} height={18} />
            </span>
            <div>
              <p className="font-mono text-xs font-medium tracking-wider text-blue-400 uppercase">
                Built-in safety boundaries
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
                Designed to inform safely, never act on your behalf
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {SECURITY_BOUNDARIES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border-subtle bg-canvas/70 p-4"
              >
                <h3 className="text-sm font-semibold text-ink-primary">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
