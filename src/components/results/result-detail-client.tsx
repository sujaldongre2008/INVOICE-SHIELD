"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ResultActionPanels } from "@/components/results/result-action-panels";
import { InlineHighlightsViewer } from "@/components/shared/inline-highlights-viewer";
import { PageHeader } from "@/components/workspace/page-header";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
  CopyButton,
  DownloadIcon,
  EmptyState,
  FileSearchIcon,
  SeverityBadge,
  SparklesIcon,
  buttonClassName,
} from "@/components/ui";
import { downloadInvestigationPdf } from "@/lib/pdf-export";
import {
  InvestigationRecordSchema,
  type ConcernLevel,
  type InvestigationRecord,
} from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

const EPHEMERAL_RESULT_KEY = "invoiceshield_ephemeral_result_v1";

const BANNER_STYLES: Record<
  ConcernLevel,
  { bg: string; border: string; accent: string }
> = {
  high: {
    bg: "var(--risk-high-bg)",
    border: "var(--risk-high-border)",
    accent: "var(--risk-high)",
  },
  medium: {
    bg: "var(--risk-medium-bg)",
    border: "var(--risk-medium-border)",
    accent: "var(--risk-medium)",
  },
  low: {
    bg: "var(--risk-low-bg)",
    border: "var(--risk-low-border)",
    accent: "var(--risk-low)",
  },
};

function readEphemeralRecord(id: string): InvestigationRecord | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.sessionStorage.getItem(EPHEMERAL_RESULT_KEY);
    if (!raw) return undefined;
    const parsed = InvestigationRecordSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.id !== id) return undefined;
    return parsed.data;
  } catch {
    return undefined;
  }
}

function buildCopySummary(record: InvestigationRecord): string {
  const lines = [
    `InvoiceShield Analysis Report — ${record.title}`,
    `Concern: ${record.result.concern.toUpperCase()} — ${record.result.headline}`,
    `Sender: ${record.sender || "(not provided)"}`,
    `Subject: ${record.subject || "(not provided)"}`,
    "",
    `Summary: ${record.result.summary}`,
    "",
    `Verified evidence quotes (${record.result.evidenceQuotes.length}):`,
    ...record.result.evidenceQuotes.map(
      (q, i) => `${i + 1}. [${q.category}] "${q.quote}"`
    ),
    "",
    "What could not be verified:",
    ...record.result.notVerifiable.map((n) => `- ${n}`),
  ];
  return lines.join("\n");
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ResultDetailClient({ id }: { id: string }) {
  const { hydrated, investigations, preferences } = useWorkspaceStore();
  const [exportingPdf, setExportingPdf] = useState(false);

  const savedRecord = useMemo(
    () => investigations.find((item) => item.id === id),
    [id, investigations]
  );

  const record = useMemo(() => {
    if (savedRecord) return savedRecord;
    if (!hydrated) return undefined;
    return readEphemeralRecord(id);
  }, [hydrated, id, savedRecord]);

  const isSaved = Boolean(savedRecord);

  if (!hydrated && !record) {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true">
        <div className="h-16 rounded-xl bg-surface-elevated" />
        <div className="h-28 rounded-2xl bg-surface" />
        <div className="h-64 rounded-2xl bg-surface" />
      </div>
    );
  }

  if (!record) {
    return (
      <div>
        <PageHeader section="Results" title="Investigation Not Found" />
        <EmptyState
          icon={<FileSearchIcon width={20} height={20} />}
          title="We could not find that investigation"
          description="It may have been deleted from your local workspace, or it was scanned without saving to history."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/results"
                className={buttonClassName({ variant: "secondary", size: "sm" })}
              >
                Browse Results
              </Link>
              <Link
                href="/scan"
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                Scan a New Message
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const { result } = record;
  const banner = BANNER_STYLES[result.concern];
  const sourceLabel =
    record.source === "gemini"
      ? "Live Gemini AI + Layer 1 Rules"
      : record.source === "offline-fallback"
        ? "Offline Layer 1 Rules"
        : "Pre-loaded sample case";

  return (
    <div className="space-y-6">
      <PageHeader
        section={`Results / ${record.id}`}
        title="Analysis Results"
        description={`${sourceLabel} · ${formatDateTime(result.analyzedAt)}`}
        actions={
          <>
            <CopyButton
              text={buildCopySummary(record)}
              label="Copy Summary"
              copiedLabel="Summary Copied"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={exportingPdf}
              onClick={async () => {
                setExportingPdf(true);
                try {
                  await downloadInvestigationPdf(record, preferences);
                } finally {
                  setExportingPdf(false);
                }
              }}
            >
              <DownloadIcon width={14} height={14} />
              <span>{exportingPdf ? "Exporting…" : "Export PDF"}</span>
            </Button>
          </>
        }
      />

      <Link
        href="/history"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
      >
        <ArrowLeftIcon width={14} height={14} />
        <span>Back to Investigation History</span>
      </Link>

      {/* Concern Banner */}
      <section
        className="rounded-2xl p-5 sm:p-6"
        style={{
          backgroundColor: banner.bg,
          border: `1px solid ${banner.border}`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <AlertTriangleIcon
              width={16}
              height={16}
              style={{ color: banner.accent }}
            />
            <span style={{ color: banner.accent }}>{result.headline}</span>
          </div>
          <SeverityBadge level={result.concern} />
        </div>
        <h2 className="mt-2.5 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
          {record.title}
        </h2>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-slate-300">
          <span>
            <strong className="text-ink-muted">Sender:</strong>{" "}
            {record.sender || "(not provided)"}
          </span>
          {record.subject && (
            <span>
              <strong className="text-ink-muted">Subject:</strong>{" "}
              {record.subject}
            </span>
          )}
        </div>
      </section>

      {/* Inline red-flag highlights */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              Where this email is suspected (direct inline highlights)
            </CardTitle>
            <CardDescription>
              Every highlighted phrase is verified verbatim against the
              submitted text.
            </CardDescription>
          </div>
        </CardHeader>
        <InlineHighlightsViewer
          sender={record.sender || undefined}
          subject={record.subject || undefined}
          body={record.body}
          highlights={result.inlineHighlights}
        />
      </Card>

      {/* AI assessment & Key indicators */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="mb-3">
            <div>
              <div className="flex items-center gap-2">
                <SparklesIcon width={16} height={16} className="text-blue-400" />
                <CardTitle>AI assessment &amp; reasoning</CardTitle>
              </div>
              <CardDescription>{result.aiDisclaimer}</CardDescription>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <CheckCircleIcon width={12} height={12} />
              {result.droppedQuotesCount > 0
                ? `Quote Gate dropped ${result.droppedQuotesCount} unverified`
                : "Quote Gate verified"}
            </span>
          </CardHeader>
          <p className="text-sm leading-relaxed text-ink-primary">
            {result.summary}
          </p>
          {result.aiAssessment && (
            <p className="mt-3 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-4 text-sm leading-relaxed text-ink-secondary">
              {result.aiAssessment}
            </p>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Key indicators identified</CardTitle>
              <CardDescription>
                {result.indicators.length} signal{" "}
                {result.indicators.length === 1 ? "category" : "categories"}{" "}
                flagged across this message.
              </CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-2.5">
            {result.indicators.map((ind) => (
              <div
                key={`${ind.category}-${ind.label}`}
                className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-primary">
                    {ind.label}
                  </span>
                  <SeverityBadge level={ind.concern} compact />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {ind.explanation}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Verbatim Evidence Quotes */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Evidence from actual submitted message</CardTitle>
            <CardDescription>
              {result.evidenceQuotes.length} verbatim{" "}
              {result.evidenceQuotes.length === 1 ? "quote" : "quotes"} confirmed
              inside the original message text.
            </CardDescription>
          </div>
        </CardHeader>

        {result.evidenceQuotes.length === 0 ? (
          <p className="text-xs text-ink-secondary">
            No suspicious phrases required verbatim quoting for this message.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {result.evidenceQuotes.map((ev, idx) => (
              <div
                key={ev.id}
                className="rounded-xl border border-border-subtle bg-canvas/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-400">
                    Evidence #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
                      {ev.source === "ai" ? "AI" : "Rule"}
                    </span>
                    <SeverityBadge level={ev.concern} compact />
                  </div>
                </div>
                <blockquote className="mt-2.5 border-l-2 border-border-strong pl-3 font-mono text-xs leading-relaxed text-slate-200">
                  &ldquo;{ev.quote}&rdquo;
                </blockquote>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {ev.explanation}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-risk-low">
                  <CheckCircleIcon width={12} height={12} />
                  Verified verbatim
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Interactive technical checks, links, checklist, blind spots & notes */}
      <ResultActionPanels key={record.id} record={record} isSaved={isSaved} />
    </div>
  );
}
