import Link from "next/link";
import { ShieldCheckIcon } from "@/components/ui";

const FOOTER_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/scan", label: "Scanner" },
  { href: "/url-analysis", label: "URL Analysis" },
  { href: "/settings", label: "Settings" },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-border-subtle bg-sidebar/70">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink-primary">
            <ShieldCheckIcon width={16} height={16} className="text-blue-400" />
            <span>InvoiceShield</span>
            <span className="font-mono text-[11px] font-normal text-ink-muted">
              · Team NOVATRIX (HLT-SEC-42)
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            Advisory analysis only — verify payments independently before
            transferring funds.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-5 text-xs text-ink-secondary"
        >
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-ink-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
