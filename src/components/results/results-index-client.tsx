"use client";

import Link from "next/link";
import { PageHeader } from "@/components/workspace/page-header";
import {
  ArrowRightIcon,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FileSearchIcon,
  ScanIcon,
  SeverityBadge,
  buttonClassName,
} from "@/components/ui";
import { useWorkspaceStore } from "@/lib/workspace-store";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const SOURCE_LABELS: Record<string, string> = {
  gemini: "Gemini AI",
  "offline-fallback": "Offline rules",
  sample: "Sample case",
};

export function ResultsIndexClient() {
  const { investigations } = useWorkspaceStore();
  const latest = investigations[0];

  return (
    <div>
      <PageHeader
        section="Analysis Results"
        title="Analysis Results"
        description="Select a saved investigation to inspect verbatim evidence, inline red-flag highlights, and verification limits."
        actions={
          <Link
            href="/scan"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            <ScanIcon width={15} height={15} />
            <span>New Scan</span>
          </Link>
        }
      />

      {!latest ? (
        <EmptyState
          icon={<FileSearchIcon width={20} height={20} />}
          title="No saved investigations yet"
          description="Scan a suspicious invoice or message to generate an evidence-first analysis report."
          action={
            <Link
              href="/scan"
              className={buttonClassName({ variant: "primary", size: "md" })}
            >
              Scan a Message
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Featured latest investigation */}
          <Card elevated className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] font-medium tracking-wider text-blue-400 uppercase">
                  Most recent investigation
                </span>
                <SeverityBadge level={latest.result.concern} />
              </div>
              <span className="font-mono text-xs text-ink-muted">
                {SOURCE_LABELS[latest.source] ?? latest.source} ·{" "}
                {formatDate(latest.createdAt)}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-ink-primary">
              {latest.title}
            </h2>
            {latest.sender && (
              <p className="mt-1 font-mono text-xs text-ink-muted">
                Sender: {latest.sender}
              </p>
            )}
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-secondary">
              {latest.result.summary}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link
                href={`/results/${latest.id}`}
                className={buttonClassName({ variant: "primary", size: "md" })}
              >
                <span>Open Full Report</span>
                <ArrowRightIcon width={15} height={15} />
              </Link>
              <span className="text-xs text-ink-muted">
                {latest.result.evidenceQuotes.length} verbatim quote(s) ·{" "}
                {latest.result.defangedLinks.length} link(s) inspected
              </span>
            </div>
          </Card>

          {/* All selectable investigations */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Select an investigation to review</CardTitle>
                <CardDescription>
                  {investigations.length} saved{" "}
                  {investigations.length === 1 ? "case" : "cases"} in your local
                  workspace.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="divide-y divide-border-subtle">
              {investigations.map((item) => (
                <Link
                  key={item.id}
                  href={`/results/${item.id}`}
                  className="flex flex-col justify-between gap-3 py-4 transition-colors first:pt-1 last:pb-1 hover:bg-surface-elevated/40 sm:flex-row sm:items-center sm:rounded-lg sm:px-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge level={item.result.concern} />
                      <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        {SOURCE_LABELS[item.source] ?? item.source}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-ink-primary">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-ink-muted">
                      {item.sender || "No sender provided"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 text-xs text-ink-muted">
                    <span>{item.result.evidenceQuotes.length} quotes</span>
                    <span className="hidden sm:inline">
                      {formatDate(item.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-blue-400">
                      Review
                      <ArrowRightIcon width={13} height={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
