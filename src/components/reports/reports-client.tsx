"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  ArrowRightIcon,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DownloadIcon,
  EmptyState,
  ExternalLinkIcon,
  MetricCard,
  ReportIcon,
  SeverityBadge,
  buttonClassName,
} from "@/components/ui";
import {
  downloadInvestigationPdf,
  downloadWorkspaceSummaryPdf,
} from "@/lib/pdf-export";
import {
  INDICATOR_CATEGORY_LABELS,
  type IndicatorCategory,
} from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

const DONUT_RADIUS = 52;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function ReportsClient() {
  const { investigations, preferences } = useWorkspaceStore();
  const [exportingId, setExportingId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    let liveGemini = 0;
    let totalQuotes = 0;
    const categoryCounts = new Map<IndicatorCategory, number>();

    for (const inv of investigations) {
      if (inv.result.concern === "high") high += 1;
      else if (inv.result.concern === "medium") medium += 1;
      else low += 1;

      if (inv.source === "gemini") liveGemini += 1;
      totalQuotes += inv.result.evidenceQuotes.length;

      for (const ind of inv.result.indicators) {
        categoryCounts.set(
          ind.category,
          (categoryCounts.get(ind.category) ?? 0) + 1
        );
      }
    }

    const categories = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({
        category,
        label: INDICATOR_CATEGORY_LABELS[category],
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      total: investigations.length,
      high,
      medium,
      low,
      liveGemini,
      totalQuotes,
      categories,
      maxCat: Math.max(1, categories[0]?.count ?? 1),
    };
  }, [investigations]);

  const donutSegments = useMemo(() => {
    const total = Math.max(1, metrics.total);
    const tiers = [
      { label: "Low", count: metrics.low, color: "#34d399" },
      { label: "Medium", count: metrics.medium, color: "#fbbf24" },
      { label: "High", count: metrics.high, color: "#f87171" },
    ];
    let offset = 0;
    return tiers.map((tier) => {
      const fraction = tier.count / total;
      const length = fraction * DONUT_CIRCUMFERENCE;
      const segment = {
        ...tier,
        dasharray: `${length} ${DONUT_CIRCUMFERENCE - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return segment;
    });
  }, [metrics.high, metrics.low, metrics.medium, metrics.total]);

  async function handleSummaryPdf() {
    setExportingId("summary");
    try {
      await downloadWorkspaceSummaryPdf(investigations, preferences);
    } finally {
      setExportingId(null);
    }
  }

  async function handleCasePdf(id: string) {
    const record = investigations.find((item) => item.id === id);
    if (!record) return;
    setExportingId(id);
    try {
      await downloadInvestigationPdf(record, preferences);
    } finally {
      setExportingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="Security Reports"
        title="Security Reports"
        description="Download audit-ready PDF reports with optional sender redaction, blind-spot notes, and official reporting links."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleSummaryPdf}
            disabled={investigations.length === 0 || exportingId === "summary"}
          >
            <DownloadIcon width={14} height={14} />
            <span>
              {exportingId === "summary" ? "Generating…" : "Export Summary PDF"}
            </span>
          </Button>
        }
      />

      {/* 4 KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total cases"
          value={metrics.total}
          hint="Included in summary PDF"
        />
        <MetricCard
          label="Live Gemini analyses"
          value={metrics.liveGemini}
          hint="AI-assisted reviews"
          tone="info"
        />
        <MetricCard
          label="High concern cases"
          value={metrics.high}
          hint="Flagged hold & verify"
          tone="high"
        />
        <MetricCard
          label="Verbatim evidence quotes"
          value={metrics.totalQuotes}
          hint="Verified inside source text"
          tone="low"
        />
      </div>

      {/* SVG Charts row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Donut chart */}
        <Card className="lg:col-span-5">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Risk tier share</CardTitle>
              <CardDescription>
                Proportion of Low, Medium, and High concern reviews.
              </CardDescription>
            </div>
          </CardHeader>

          <div className="flex flex-col items-center gap-6 py-3 sm:flex-row sm:justify-center">
            <svg
              width="148"
              height="148"
              viewBox="0 0 140 140"
              role="img"
              aria-label="Risk tier share donut chart"
              className="shrink-0 -rotate-90"
            >
              <circle
                cx="70"
                cy="70"
                r={DONUT_RADIUS}
                fill="none"
                stroke="#1b2842"
                strokeWidth="18"
              />
              {metrics.total > 0 &&
                donutSegments.map((seg) =>
                  seg.count > 0 ? (
                    <circle
                      key={seg.label}
                      cx="70"
                      cy="70"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                    />
                  ) : null
                )}
            </svg>

            <div className="space-y-2.5 text-xs">
              {donutSegments.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center justify-between gap-6"
                >
                  <span className="inline-flex items-center gap-2 text-ink-secondary">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {seg.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Horizontal SVG bar chart */}
        <Card className="lg:col-span-7">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Fraud indicator categories</CardTitle>
              <CardDescription>
                Signal counts across all recorded cases.
              </CardDescription>
            </div>
          </CardHeader>

          {metrics.categories.length === 0 ? (
            <p className="rounded-xl border border-border-subtle bg-canvas/60 p-4 text-xs text-ink-muted">
              No indicator data yet.
            </p>
          ) : (
            <svg
              width="100%"
              height={metrics.categories.length * 36 + 8}
              role="img"
              aria-label="Fraud indicator categories bar chart"
              className="overflow-visible"
            >
              {metrics.categories.map((cat, idx) => {
                const y = idx * 36 + 6;
                const barPct = Math.max(
                  6,
                  Math.round((cat.count / metrics.maxCat) * 100)
                );
                return (
                  <g key={cat.category} transform={`translate(0, ${y})`}>
                    <text
                      x="0"
                      y="11"
                      fill="#cbd5e1"
                      fontSize="11.5"
                      fontFamily="var(--font-sans)"
                    >
                      {cat.label}
                    </text>
                    <text
                      x="100%"
                      y="11"
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                    >
                      {cat.count}
                    </text>
                    <rect
                      x="0"
                      y="18"
                      width="100%"
                      height="8"
                      rx="4"
                      fill="#111b30"
                    />
                    <rect
                      x="0"
                      y="18"
                      width={`${barPct}%`}
                      height="8"
                      rx="4"
                      fill="#3b82f6"
                    />
                  </g>
                );
              })}
            </svg>
          )}
        </Card>
      </div>

      {/* Individual case reports */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Individual case reports</CardTitle>
            <CardDescription>
              Sender local-part masking is currently{" "}
              <strong className="text-ink-primary">
                {preferences.maskSenderInPdf ? "enabled" : "disabled"}
              </strong>{" "}
              · Blind spots section is{" "}
              <strong className="text-ink-primary">
                {preferences.includeNotVerifiableInPdf ? "included" : "excluded"}
              </strong>
              .
            </CardDescription>
          </div>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            <span>Configure PDF redaction options</span>
            <ArrowRightIcon width={13} height={13} />
          </Link>
        </CardHeader>

        {investigations.length === 0 ? (
          <EmptyState
            icon={<ReportIcon width={20} height={20} />}
            title="No reports to export yet"
            description="Scan a suspicious message or restore sample cases in Settings to generate PDF reports."
            action={
              <Link
                href="/scan"
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                Scan a Message
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs font-medium text-ink-muted">
                  <th className="pb-3 pr-4">Case title</th>
                  <th className="pb-3 pr-4">Concern level</th>
                  <th className="pb-3 pr-4">Source</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {investigations.map((inv) => (
                  <tr
                    key={inv.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="max-w-[260px] truncate py-3 pr-4 font-medium text-ink-primary">
                      <Link
                        href={`/results/${inv.id}`}
                        className="hover:text-blue-400"
                      >
                        {inv.title}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      <SeverityBadge level={inv.result.concern} />
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink-secondary">
                      {inv.source}
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted whitespace-nowrap">
                      {inv.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCasePdf(inv.id)}
                        disabled={exportingId === inv.id}
                      >
                        <DownloadIcon width={13} height={13} />
                        <span>
                          {exportingId === inv.id ? "Creating…" : "Download PDF"}
                        </span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Reporting links reminder */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4 text-xs text-ink-muted">
          <span>Every exported PDF includes official reporting links:</span>
          <a
            href="https://www.cert-in.org.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
          >
            CERT-In <ExternalLinkIcon width={11} height={11} />
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
          >
            cybercrime.gov.in <ExternalLinkIcon width={11} height={11} />
          </a>
        </div>
      </Card>
    </div>
  );
}
