"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  CloseIcon,
  DashboardIcon,
  ExtensionIcon,
  FileSearchIcon,
  HistoryIcon,
  LinkIcon,
  MenuIcon,
  ReportIcon,
  ScanIcon,
  SettingsIcon,
  ShieldCheckIcon,
} from "@/components/ui";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: DashboardIcon },
  { href: "/scan", label: "Scan Message", icon: ScanIcon },
  { href: "/results", label: "Analysis Results", icon: FileSearchIcon },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/url-analysis", label: "URL Analysis", icon: LinkIcon },
  { href: "/extension", label: "Browser Extension", icon: ExtensionIcon },
  { href: "/reports", label: "Security Reports", icon: ReportIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  return href !== "/" && pathname.startsWith(`${href}/`);
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 border-b border-border-subtle px-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 text-ink-primary transition-opacity hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/35 bg-blue-500/15 text-blue-400">
            <ShieldCheckIcon width={17} height={17} />
          </span>
          <span className="text-sm font-semibold tracking-tight">
            InvoiceShield
          </span>
        </Link>
      </div>

      {/* Nav links */}
      <nav aria-label="Workspace" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {WORKSPACE_NAV.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border border-blue-500/30 bg-blue-500/15 text-blue-300"
                  : "border border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
              }`}
            >
              <Icon
                width={16}
                height={16}
                className={active ? "text-blue-400" : "text-ink-muted"}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer back link */}
      <div className="border-t border-border-subtle p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink-primary"
        >
          <ArrowLeftIcon width={14} height={14} />
          <span>Return to overview page</span>
        </Link>
      </div>
    </div>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border-subtle bg-sidebar lg:block">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-border-strong bg-sidebar shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-3 rounded-lg p-1.5 text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
            >
              <CloseIcon width={18} height={18} />
            </button>
            <SidebarContent
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border-subtle bg-sidebar/95 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-primary"
          >
            <MenuIcon width={16} height={16} />
            <span>Menu</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-primary"
          >
            <ShieldCheckIcon width={16} height={16} className="text-blue-400" />
            <span>InvoiceShield</span>
          </Link>
        </div>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
