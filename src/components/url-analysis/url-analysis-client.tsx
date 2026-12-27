"use client";

import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  AlertTriangleIcon,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CopyButton,
  InfoIcon,
  LinkIcon,
  LockIcon,
  SeverityBadge,
  SparklesIcon,
  TrashIcon,
} from "@/components/ui";
import { SAMPLE_URLS } from "@/lib/samples";
import type { DefangedLink, UrlCheckRecord } from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

interface AnalyzeUrlApiResponse {
  ok: boolean;
  error?: string;
  result?: {
    link: DefangedLink;
    concern: "low" | "medium" | "high";
    summary: string;
    aiExplanation?: string;
    notVerifiable: string[];
    source: "gemini" | "offline-fallback";
    checkedAt: string;
    aiFallbackReason?: string;
  };
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function UrlAnalysisClient({ initialUrl = "" }: { initialUrl?: string }) {
  const { urlChecks, saveUrlCheck, deleteUrlCheck, clearUrlChecks } =
    useWorkspaceStore();

  const [urlInput, setUrlInput] = useState(initialUrl);
  const [includeAi, setIncludeAi] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<UrlCheckRecord | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!urlInput.trim()) {
      setError("Please paste a URL (hxxp:// or https://...) to inspect.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: urlInput.trim(),
          includeAi,
        }),
      });

      const payload = (await response.json()) as AnalyzeUrlApiResponse;
      if (!response.ok || !payload.ok || !payload.result) {
        setError(payload.error ?? "Unable to inspect that URL.");
        return;
      }

      const record: UrlCheckRecord = {
        id: `url-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        inputUrl: urlInput.trim(),
        link: payload.result.link,
        concern: payload.result.concern,
        summary: payload.result.summary,
        aiExplanation: payload.result.aiExplanation,
        notVerifiable: payload.result.notVerifiable,
        source: payload.result.source,
        checkedAt: payload.result.checkedAt,
      };

      saveUrlCheck(record);
      setActiveResult(record);
    } catch {
      setError("Network error while reaching /api/analyze-url. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="URL Analysis"
        title="URL Analysis"
        description="Inspect suspicious payment or login links statically. InvoiceShield defangs every link and never opens or fetches the destination site."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form + Active Result */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="mb-3">
              <div>
                <CardTitle>Static link inspection (never opened)</CardTitle>
                <CardDescription>
                  Accepts standard URLs or already-defanged hxxp:// / [.] links.
                </CardDescription>
              </div>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="url-inspect-input"
                  className="mb-1.5 block text-xs font-medium text-ink-secondary"
                >
                  Suspicious URL to inspect
                </label>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id="url-inspect-input"
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="hxxp:// or https://example.com/invoice/..."
                    className="min-w-0 flex-1 rounded-lg border border-border-strong bg-canvas px-3 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none sm:text-sm"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting || !urlInput.trim()}
                  >
                    <LinkIcon width={15} height={15} />
                    <span>{submitting ? "Inspecting…" : "Inspect URL"}</span>
                  </Button>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={includeAi}
                  onChange={(e) => setIncludeAi(e.target.checked)}
                  className="h-4 w-4 rounded border-border-strong bg-canvas accent-blue-500"
                />
                <span>
                  Include plain-English AI interpretation (server-side Gemini,
                  link string only)
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
                >
                  <AlertTriangleIcon
                    width={15}
                    height={15}
                    className="mt-0.5 shrink-0 text-risk-high"
                  />
                  <span>{error}</span>
                </div>
              )}
            </form>
          </Card>

          {/* Active result */}
          {activeResult && (
            <Card elevated className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <SeverityBadge level={activeResult.concern} />
                  <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
                    {activeResult.source === "gemini"
                      ? "Gemini AI + Static rules"
                      : "Static rules only"}
                  </span>
                </div>
                <CopyButton
                  text={activeResult.link.defanged}
                  label="Copy defanged URL"
                  copiedLabel="Copied"
                />
              </div>

              <div className="rounded-xl border border-border-subtle bg-canvas p-3.5">
                <p className="font-mono text-[11px] text-ink-muted">
                  Defanged link (safe to share, cannot be clicked)
                </p>
                <p className="mt-1 break-all font-mono text-xs text-amber-300 select-all sm:text-sm">
                  {activeResult.link.defanged}
                </p>
              </div>

              <p className="text-sm font-medium text-ink-primary">
                {activeResult.summary}
              </p>

              {/* Structural flags */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "HTTPS", value: activeResult.link.isHttps ? "Yes" : "No" },
                  { label: "IP host", value: activeResult.link.isIpHost ? "Yes" : "No" },
                  { label: "Shortener", value: activeResult.link.isShortener ? "Yes" : "No" },
                  { label: "Suspicious TLD", value: activeResult.link.suspiciousTld ? "Yes" : "No" },
                ].map((flag) => (
                  <div
                    key={flag.label}
                    className="rounded-lg border border-border-subtle bg-canvas/70 px-3 py-2"
                  >
                    <p className="text-[11px] text-ink-muted">{flag.label}</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-ink-primary">
                      {flag.value}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-ink-primary">
                  Structural reasons
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
                  {activeResult.link.reasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {activeResult.aiExplanation && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                    <SparklesIcon width={14} height={14} />
                    <span>Plain-English AI opinion</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {activeResult.aiExplanation}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border-subtle bg-canvas/60 p-3.5">
                <p className="text-xs font-semibold text-ink-primary">
                  What could not be verified
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-ink-muted">
                  {activeResult.notVerifiable.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </Card>
          )}

          {/* Recent URL checks */}
          <Card>
            <CardHeader className="mb-3">
              <div>
                <CardTitle>Recent URL checks</CardTitle>
                <CardDescription>
                  Stored locally in your browser (latest 50 checks).
                </CardDescription>
              </div>
              {urlChecks.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearUrlChecks}>
                  Clear log
                </Button>
              )}
            </CardHeader>

            {urlChecks.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-canvas/60 p-4 text-xs text-ink-muted">
                No URL checks saved yet. Paste a link above or choose a sample
                URL to test.
              </p>
            ) : (
              <div className="divide-y divide-border-subtle">
                {urlChecks.map((check) => (
                  <div
                    key={check.id}
                    className="flex flex-col justify-between gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveResult(check)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge level={check.concern} compact />
                        <span className="font-mono text-[11px] text-ink-muted">
                          {formatDateTime(check.checkedAt)}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-ink-primary hover:text-blue-400">
                        {check.link.defanged}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteUrlCheck(check.id)}
                      aria-label="Delete URL check"
                      className="cursor-pointer self-start rounded-md border border-border-subtle p-1.5 text-ink-muted transition-colors hover:border-red-500/35 hover:text-red-300 sm:self-center"
                    >
                      <TrashIcon width={13} height={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right sidebar — sample URLs & advisory */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader className="mb-3">
              <div>
                <CardTitle>Sample URLs to test</CardTitle>
                <CardDescription>
                  Safe fictional defanged examples (RFC 5737 / .example).
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3">
              {SAMPLE_URLS.map((sample) => (
                <div
                  key={sample.id}
                  className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SeverityBadge level={sample.expectedConcern} compact />
                    <button
                      type="button"
                      onClick={() => {
                        setUrlInput(sample.url);
                        setError(null);
                      }}
                      className="cursor-pointer text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                    >
                      Use URL
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-ink-primary">
                    {sample.label}
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-ink-muted">
                    {sample.url}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-blue-500/20 bg-blue-500/[0.04]">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
              <LockIcon width={15} height={15} className="text-blue-400" />
              <span>Zero-click safety guarantee</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              Aligned with OWASP SSRF prevention guidelines, InvoiceShield
              parses URL strings purely as text. It never sends DNS lookups,
              HTTP requests, or headless browser visits to any submitted link.
            </p>
            <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-ink-muted">
              <InfoIcon width={13} height={13} className="mt-0.5 shrink-0" />
              <span>
                A Low-concern static check does not prove the destination site
                is legitimate. Always use saved bookmarks.
              </span>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
