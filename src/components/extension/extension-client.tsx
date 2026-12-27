"use client";

import { useState, useSyncExternalStore } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CopyButton,
  DownloadIcon,
  ExtensionIcon,
  LockIcon,
  RefreshIcon,
  buttonClassName,
} from "@/components/ui";

const INSTALL_STEPS = [
  "Click Download Extension (.zip) above and unzip the invoiceshield-extension folder.",
  "Open chrome://extensions (or edge://extensions) and enable Developer mode.",
  "Click Load unpacked and select the extracted invoiceshield-extension folder (containing manifest.json).",
  "Open a message in Gmail, click the InvoiceShield icon, and run a local rule check before optionally calling /api/analyze.",
];

const CONTROL_POINTS = [
  "Runs deterministic local rule checks in your browser first before touching any backend endpoint.",
  "Calls /api/analyze only when you explicitly click the optional AI analysis button.",
  "Zero OAuth tokens, zero Gmail API permissions, and zero email passwords required.",
  "Explicitly reminds you that SPF, DKIM, and DMARC cannot be verified from the Gmail DOM alone — upload the .eml file in /scan to inspect headers.",
];

function subscribeNoop() {
  return () => {};
}

function getClientOrigin(): string {
  return typeof window !== "undefined"
    ? window.location.origin
    : "http://localhost:3000";
}

function getServerOrigin(): string {
  return "http://localhost:3000";
}

export function ExtensionClient() {
  const backendUrl = useSyncExternalStore(
    subscribeNoop,
    getClientOrigin,
    getServerOrigin
  );
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);

  function handleRefresh() {
    setRefreshedAt(
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="Browser Extension"
        title="Browser Extension"
        description="Install the Manifest V3 Gmail Fraud Inspector prototype in developer mode to triage opened emails locally."
        actions={
          <a
            href="/api/extension/download"
            download="invoiceshield-extension.zip"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            <DownloadIcon width={14} height={14} />
            <span>Download Extension (.zip)</span>
          </a>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Install guide */}
        <Card className="lg:col-span-7">
          <CardHeader className="mb-3">
            <div>
              <div className="flex items-center gap-2">
                <ExtensionIcon width={16} height={16} className="text-blue-400" />
                <CardTitle>Gmail Fraud Inspector (Developer Mode Prototype)</CardTitle>
              </div>
              <CardDescription>
                Unpacked Manifest V3 setup for Chrome and Microsoft Edge.
              </CardDescription>
            </div>
          </CardHeader>

          <ol className="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
            {INSTALL_STEPS.map((step, idx) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas/70 p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/15 font-mono text-xs font-semibold text-blue-300">
                  {idx + 1}
                </span>
                <span className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {step}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-5 border-t border-border-subtle pt-4">
            <label
              htmlFor="ext-backend-url"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Dashboard backend URL (paste into extension popup)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="ext-backend-url"
                type="text"
                readOnly
                value={backendUrl}
                className="min-w-0 flex-1 rounded-lg border border-border-strong bg-canvas px-3 py-2 font-mono text-xs text-ink-primary select-all focus:border-blue-500 focus:outline-none"
              />
              <CopyButton text={backendUrl} label="Copy" copiedLabel="Copied" />
            </div>
          </div>
        </Card>

        {/* Privacy & control card */}
        <Card className="border-blue-500/20 bg-blue-500/[0.04] lg:col-span-5">
          <div className="flex items-center gap-2 text-base font-semibold text-ink-primary">
            <LockIcon width={16} height={16} className="text-blue-400" />
            <span>How this prototype keeps you in control</span>
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            {CONTROL_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Synced scans panel */}
      <Card>
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Scans synced from extension</CardTitle>
            <CardDescription>
              Extension calls are stateless by default so nothing is stored on
              the server without a database adapter.
              {refreshedAt ? ` · Last checked at ${refreshedAt}` : ""}
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            <RefreshIcon width={14} height={14} />
            <span>Refresh</span>
          </Button>
        </CardHeader>

        <div className="rounded-xl border border-dashed border-border-strong bg-canvas/60 px-5 py-8 text-center">
          <p className="text-sm font-medium text-ink-primary">
            No extension scans synced yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
            When you click &ldquo;Send to /api/analyze&rdquo; inside the
            extension popup, results display directly in the popup without
            persisting inbox contents on the server.
          </p>
        </div>
      </Card>
    </div>
  );
}
