import Link from "next/link";
import { ShieldCheckIcon, buttonClassName } from "@/components/ui";

const NAV_LINKS = [
  { href: "#capabilities", label: "Capabilities" },
  { href: "#how-it-works", label: "How it Works" },
  { href: "#sample-cases", label: "Sample Cases" },
  { href: "#security", label: "Security" },
];

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-ink-primary transition-opacity hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/35 bg-blue-500/15 text-blue-400">
            <ShieldCheckIcon width={18} height={18} />
          </span>
          <span className="text-base font-semibold tracking-tight">
            InvoiceShield
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-ink-secondary transition-colors hover:text-ink-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            Open Workspace
          </Link>
        </div>
      </div>
    </header>
  );
}
