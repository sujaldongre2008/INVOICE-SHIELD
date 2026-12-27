"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  Button,
  Card,
  DownloadIcon,
  EmptyState,
  HistoryIcon,
  ScanIcon,
  SearchIcon,
  SeverityBadge,
  TrashIcon,
  buttonClassName,
} from "@/components/ui";
import {
  exportInvestigationsCsv,
  triggerBrowserDownload,
} from "@/lib/exporters";
import type { ConcernLevel, HistoryFilter } from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

type SortMode = "newest" | "oldest" | "highest";

const FILTER_OPTIONS: Array<{ value: HistoryFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const CONCERN_RANK: Record<ConcernLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function HistoryClient() {
  const { investigations, preferences, deleteInvestigation } =
    useWorkspaceStore();

  const [query, setQuery] = useState("");
  const [filterOverride, setFilterOverride] = useState<HistoryFilter | null>(
    null
  );
  const [sortBy, setSortBy] = useState<SortMode>("newest");

  const activeFilter = filterOverride ?? preferences.defaultHistoryFilter;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = investigations.filter((inv) => {
      if (activeFilter !== "all" && inv.result.concern !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inv.title.toLowerCase().includes(q) ||
        inv.sender.toLowerCase().includes(q) ||
        inv.subject.toLowerCase().includes(q) ||
        inv.notes.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "highest") {
        const diff =
          CONCERN_RANK[b.result.concern] - CONCERN_RANK[a.result.concern];
        if (diff !== 0) return diff;
      }
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortBy === "oldest" ? ta - tb : tb - ta;
    });
  }, [activeFilter, investigations, query, sortBy]);

  function handleExportCsv() {
    const csv = exportInvestigationsCsv(filtered, {
      maskSender: preferences.maskSenderInPdf,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      `invoiceshield-history-${stamp}.csv`,
      csv,
      "text/csv;charset=utf-8;"
    );
  }

  function handleDelete(id: string, title: string) {
    const ok = window.confirm(`Delete "${title}" from your local workspace?`);
    if (ok) deleteInvestigation(id);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="Investigation History"
        title="History"
        description="Search, filter, sort, export, or remove saved message analyses stored locally in your browser."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
            >
              <DownloadIcon width={14} height={14} />
              <span>Export CSV</span>
            </Button>
            <Link
              href="/scan"
              className={buttonClassName({ variant: "primary", size: "sm" })}
            >
              <ScanIcon width={14} height={14} />
              <span>New Scan</span>
            </Link>
          </>
        }
      />

      {/* Filter & search bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <SearchIcon
              width={15}
              height={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, sender, subject, or notes..."
              aria-label="Search investigations"
              className="w-full rounded-lg border border-border-strong bg-canvas py-2 pr-3 pl-9 text-sm text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by concern level"
              className="inline-flex rounded-lg border border-border-strong bg-canvas p-1"
            >
              {FILTER_OPTIONS.map((opt) => {
                const selected = activeFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilterOverride(opt.value)}
                    aria-pressed={selected}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-blue-500/20 text-blue-300"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Sort investigations"
              className="rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs text-ink-primary focus:border-blue-500 focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest concern first</option>
            </select>
          </div>
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Showing{" "}
          <span className="font-mono font-semibold text-ink-secondary">
            {filtered.length}
          </span>{" "}
          of{" "}
          <span className="font-mono font-semibold text-ink-secondary">
            {investigations.length}
          </span>{" "}
          {investigations.length === 1 ? "investigation" : "investigations"}
        </p>
      </Card>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon width={20} height={20} />}
          title={
            investigations.length === 0
              ? "No investigations saved yet"
              : "No matching investigations"
          }
          description={
            investigations.length === 0
              ? "Run a scan or restore sample demo cases from Settings to see history records here."
              : "Try clearing your search query or switching to the All concern filter."
          }
          action={
            investigations.length === 0 ? (
              <Link
                href="/scan"
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                Scan a Message
              </Link>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setFilterOverride("all");
                }}
              >
                Reset filters
              </Button>
            )
          }
        />
      ) : (
        <Card className="p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-sidebar/50 text-xs font-medium text-ink-muted">
                  <th className="px-4 py-3">Investigation</th>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Concern</th>
                  <th className="px-4 py-3">Evidence</th>
                  <th className="px-4 py-3">Links</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="max-w-[230px] px-4 py-3.5">
                      <Link
                        href={`/results/${inv.id}`}
                        className="block truncate font-medium text-ink-primary hover:text-blue-400"
                      >
                        {inv.title}
                      </Link>
                      {inv.notes && (
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                          {inv.notes}
                        </p>
                      )}
                    </td>
                    <td className="max-w-[190px] truncate px-4 py-3.5 font-mono text-xs text-ink-secondary">
                      {inv.sender || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge level={inv.result.concern} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">
                      {inv.result.evidenceQuotes.length}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">
                      {inv.result.defangedLinks.length}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                      {formatDate(inv.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/results/${inv.id}`}
                          className="rounded-md border border-border-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-hover"
                        >
                          Open
                        </Link>
                        <Link
                          href={`/results/${inv.id}`}
                          className="rounded-md border border-border-subtle px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary"
                          title="Open report to export PDF"
                        >
                          PDF
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(inv.id, inv.title)}
                          aria-label={`Delete ${inv.title}`}
                          className="cursor-pointer rounded-md border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 transition-colors hover:bg-red-500/20"
                        >
                          <TrashIcon width={13} height={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
