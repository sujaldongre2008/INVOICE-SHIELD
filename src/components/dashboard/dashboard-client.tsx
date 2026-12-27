"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  ArrowRightIcon,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DownloadIcon,
  EmptyState,
  LinkIcon,
  MetricCard,
  ScanIcon,
  SeverityBadge,
  buttonClassName,
} from "@/components/ui";
import {
  INDICATOR_CATEGORY_LABELS,
  type IndicatorCategory,
} from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DashboardClient() {
  const { investigations, urlChecks } = useWorkspaceStore();

  const stats = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    let embeddedLinks = 0;
    const categoryCounts = new Map<IndicatorCategory, number>();

    for (const inv of investigations) {
      if (inv.result.concern === "high") high += 1;
      else if (inv.result.concern === "medium") medium += 1;
      else low += 1;

      embeddedLinks += inv.result.defangedLinks.length;

      for (const ind of inv.result.indicators) {
        categoryCounts.set(
          ind.category,
          (categoryCounts.get(ind.category) ?? 0) + 1
        );
      }
    }

    const patterns = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({
        category,
        label: INDICATOR_CATEGORY_LABELS[category],
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const maxTierCount = Math.max(1, high, medium, low);
    const maxPatternCount = Math.max(1, patterns[0]?.count ?? 1);

    return {
      total: investigations.length,
      high,
      medium,
      low,
      linksInspected: embeddedLinks + urlChecks.length,
      patterns,
      maxTierCount,
      maxPatternCount,
    };
  }, [investigations, urlChecks.length]);

  const recentCases = investigations.slice(0, 5);

  const tierBars = [
    {
      label: "Low concern",
      count: stats.low,
      color: "var(--risk-low)",
      pct: Math.round((stats.low / stats.maxTierCount) * 100),
    },
    {
      label: "Medium concern",
      count: stats.medium,
      color: "var(--risk-medium)",
      pct: Math.round((stats.medium / stats.maxTierCount) * 100),
    },
    {
      label: "High concern",
      count: stats.high,
      color: "var(--risk-high)",
      pct: Math.round((stats.high / stats.maxTierCount) * 100),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        section="Overview"
        title="Dashboard"
        description="Monitor saved invoice reviews, concern-level distribution, and recurring phishing tactics."
        actions={
          <Link
            href="/scan"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            <ScanIcon width={15} height={15} />
            <span>Scan Message</span>
          </Link>
        }
      />

      {/* 4 KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Saved investigations"
          value={stats.total}
          hint="All recorded reviews"
        />
        <MetricCard
          label="High concern"
          value={stats.high}
          hint="Hold payment & verify"
          tone="high"
        />
        <MetricCard
          label="Medium concern"
          value={stats.medium}
          hint="Requires caution"
          tone="medium"
        />
        <MetricCard
          label="Links inspected"
          value={stats.linksInspected}
          hint="Statically checked only"
          tone="info"
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Vertical concern bar chart */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Concern level distribution</CardTitle>
              <CardDescription>
                Grouped across all saved investigations in this workspace.
              </CardDescription>
            </div>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              <span>View full report</span>
              <ArrowRightIcon width={13} height={13} />
            </Link>
          </CardHeader>

          <div className="mt-4 flex h-48 items-end justify-around gap-6 rounded-xl border border-border-subtle bg-canvas/60 px-6 pt-6 pb-4">
            {tierBars.map((bar) => (
              <div
                key={bar.label}
                className="flex h-full w-20 flex-col items-center justify-end gap-2"
              >
                <span className="font-mono text-xs font-semibold text-ink-primary">
                  {bar.count}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-lg transition-all duration-300"
                    style={{
                      height: bar.count === 0 ? "4px" : `${Math.max(bar.pct, 12)}%`,
                      backgroundColor:
                        bar.count === 0 ? "var(--border-strong)" : bar.color,
                      opacity: bar.count === 0 ? 0.5 : 0.9,
                    }}
                  />
                </div>
                <span className="text-center text-[11px] font-medium text-ink-secondary">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Recurring indicator horizontal bars */}
        <Card className="flex flex-col justify-between lg:col-span-6">
          <div>
            <CardHeader>
              <div>
                <CardTitle>Recurring indicator patterns</CardTitle>
                <CardDescription>
                  Most frequent signals flagged across saved cases.
                </CardDescription>
              </div>
            </CardHeader>

            {stats.patterns.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-canvas/60 p-4 text-xs text-ink-muted">
                No patterns recorded yet. Scan a message to track recurring
                fraud tactics.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.patterns.map((pattern) => {
                  const pct = Math.round(
                    (pattern.count / stats.maxPatternCount) * 100
                  );
                  return (
                    <div key={pattern.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-primary">
                          {pattern.label}
                        </span>
                        <span className="font-mono text-ink-muted">
                          {pattern.count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.max(pct, 8)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
            <Link
              href="/url-analysis"
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              <LinkIcon width={14} height={14} />
              <span>Check URL</span>
            </Link>
            <Link
              href="/reports"
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              <DownloadIcon width={14} height={14} />
              <span>Export PDF</span>
            </Link>
          </div>
        </Card>
      </div>

      {/* Recent investigations table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recent investigations</CardTitle>
            <CardDescription>
              Latest messages reviewed in this workspace.
            </CardDescription>
          </div>
          <Link
            href="/history"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            <span>View all history</span>
            <ArrowRightIcon width={13} height={13} />
          </Link>
        </CardHeader>

        {recentCases.length === 0 ? (
          <EmptyState
            icon={<ScanIcon width={20} height={20} />}
            title="No investigations yet"
            description="Scan a suspicious invoice or load a fictional sample case to populate your dashboard."
            action={
              <Link
                href="/scan"
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                Scan Message
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs font-medium text-ink-muted">
                  <th className="pb-3 pr-4">Case title</th>
                  <th className="pb-3 pr-4">Sender</th>
                  <th className="pb-3 pr-4">Assessment</th>
                  <th className="pb-3 pr-4">Evidence</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {recentCases.map((inv) => (
                  <tr
                    key={inv.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="max-w-[240px] truncate py-3 pr-4 font-medium text-ink-primary">
                      {inv.title}
                    </td>
                    <td className="max-w-[200px] truncate py-3 pr-4 font-mono text-xs text-ink-secondary">
                      {inv.sender || "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <SeverityBadge level={inv.result.concern} />
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink-secondary">
                      {inv.result.evidenceQuotes.length}
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted whitespace-nowrap">
                      {formatShortDate(inv.createdAt)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/results/${inv.id}`}
                        className="text-xs font-medium text-blue-400 hover:text-blue-300"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
