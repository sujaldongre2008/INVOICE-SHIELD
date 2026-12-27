"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { SeverityBadge } from "@/components/ui";
import type { InlineHighlight } from "@/lib/schemas";

const HIGHLIGHT_CLASS: Record<InlineHighlight["concern"], string> = {
  high: "highlight-high",
  medium: "highlight-medium",
  low: "highlight-low",
};

const ACTIVE_RING: Record<InlineHighlight["concern"], string> = {
  high: "ring-2 ring-red-400/90",
  medium: "ring-2 ring-amber-400/90",
  low: "ring-2 ring-emerald-400/90",
};

export function InlineHighlightsViewer({
  sender,
  subject,
  body,
  highlights,
  emptyMessage = "No suspicious phrases highlighted by local rules. Still verify the sender independently before paying.",
}: {
  sender?: string;
  subject?: string;
  body: string;
  highlights: InlineHighlight[];
  emptyMessage?: string;
}) {
  const viewerPrefix = useId();
  const [selectedId, setSelectedId] = useState<string | null>(
    highlights[0]?.id ?? null
  );

  const sortedHighlights = useMemo(() => {
    const ordered = [...highlights].sort((a, b) => a.start - b.start);
    const nonOverlapping: InlineHighlight[] = [];
    let cursor = 0;
    for (const hl of ordered) {
      if (hl.start < cursor || hl.end <= hl.start || hl.end > body.length) {
        continue;
      }
      nonOverlapping.push(hl);
      cursor = hl.end;
    }
    return nonOverlapping;
  }, [body.length, highlights]);

  const counts = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    for (const hl of sortedHighlights) {
      if (hl.concern === "high") high += 1;
      else if (hl.concern === "medium") medium += 1;
      else low += 1;
    }
    return { high, medium, low };
  }, [sortedHighlights]);

  function selectHighlight(id: string, scrollTarget: "span" | "card") {
    setSelectedId(id);
    const targetEl = document.getElementById(
      `${viewerPrefix}-${scrollTarget}-${id}`
    );
    targetEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const segments: ReactNode[] = [];
  let cursor = 0;
  for (const hl of sortedHighlights) {
    if (hl.start > cursor) {
      segments.push(
        <span key={`txt-${cursor}`}>{body.slice(cursor, hl.start)}</span>
      );
    }
    const isActive = selectedId === hl.id;
    segments.push(
      <button
        key={hl.id}
        id={`${viewerPrefix}-span-${hl.id}`}
        type="button"
        onClick={() => selectHighlight(hl.id, "card")}
        className={`inline cursor-pointer text-left transition-all ${HIGHLIGHT_CLASS[hl.concern]} ${
          isActive ? ACTIVE_RING[hl.concern] : "hover:brightness-110"
        }`}
      >
        {body.slice(hl.start, hl.end)}
        <sup className="ml-1 font-mono text-[10px] font-bold opacity-90">
          [{hl.index}]
        </sup>
      </button>
    );
    cursor = hl.end;
  }
  if (cursor < body.length) {
    segments.push(<span key="txt-end">{body.slice(cursor)}</span>);
  }

  return (
    <div className="space-y-4">
      {/* Count pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <span
          className="rounded-full px-2.5 py-0.5"
          style={{
            backgroundColor: "var(--risk-high-bg)",
            border: "1px solid var(--risk-high-border)",
            color: "var(--risk-high)",
          }}
        >
          High: {counts.high}
        </span>
        <span
          className="rounded-full px-2.5 py-0.5"
          style={{
            backgroundColor: "var(--risk-medium-bg)",
            border: "1px solid var(--risk-medium-border)",
            color: "var(--risk-medium)",
          }}
        >
          Medium: {counts.medium}
        </span>
        <span
          className="rounded-full px-2.5 py-0.5"
          style={{
            backgroundColor: "var(--risk-low-bg)",
            border: "1px solid var(--risk-low-border)",
            color: "var(--risk-low)",
          }}
        >
          Low: {counts.low}
        </span>
        <span className="ml-auto text-[11px] font-normal text-ink-muted">
          Click a highlighted phrase or finding card to sync
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Annotated message body */}
        <div className="rounded-xl border border-border-subtle bg-canvas p-4 lg:col-span-7">
          {(sender || subject) && (
            <div className="mb-3 space-y-1 border-b border-border-subtle pb-3 font-mono text-xs">
              {sender && (
                <p className="truncate text-ink-secondary">
                  <span className="text-ink-muted">From: </span>
                  <span className="text-ink-primary">{sender}</span>
                </p>
              )}
              {subject && (
                <p className="text-ink-secondary">
                  <span className="text-ink-muted">Subject: </span>
                  <span className="text-ink-primary">{subject}</span>
                </p>
              )}
            </div>
          )}

          <div className="max-h-[420px] overflow-y-auto pr-1 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200 sm:text-[13px]">
            {segments}
          </div>
        </div>

        {/* Paired findings list */}
        <div className="max-h-[470px] space-y-2.5 overflow-y-auto pr-1 lg:col-span-5">
          {sortedHighlights.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-canvas/60 p-4 text-xs leading-relaxed text-ink-secondary">
              {emptyMessage}
            </div>
          ) : (
            sortedHighlights.map((hl) => {
              const isActive = selectedId === hl.id;
              return (
                <button
                  key={hl.id}
                  id={`${viewerPrefix}-card-${hl.id}`}
                  type="button"
                  onClick={() => selectHighlight(hl.id, "span")}
                  className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                    isActive
                      ? "border-blue-500/60 bg-blue-500/10"
                      : "border-border-subtle bg-canvas/70 hover:border-border-strong"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">
                      <span className="mr-1.5 font-mono text-blue-400">
                        [{hl.index}]
                      </span>
                      {hl.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
                        {hl.source === "ai" ? "AI" : "Rule"}
                      </span>
                      <SeverityBadge level={hl.concern} compact />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-3 border-l-2 border-border-strong pl-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                    &ldquo;{hl.text}&rdquo;
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    {hl.explanation}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
