"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
  CheckStatusBadge,
  ExternalLinkIcon,
  InfoIcon,
  LinkIcon,
  SeverityBadge,
  TrashIcon,
  buttonClassName,
} from "@/components/ui";
import type { InvestigationRecord } from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

export function ResultActionPanels({
  record,
  isSaved,
}: {
  record: InvestigationRecord;
  isSaved: boolean;
}) {
  const router = useRouter();
  const { updateInvestigation, deleteInvestigation } = useWorkspaceStore();

  const [title, setTitle] = useState(record.title);
  const [notes, setNotes] = useState(record.notes);
  const [savedBanner, setSavedBanner] = useState(false);

  const { result } = record;

  function handleToggleStep(stepId: string) {
    if (!isSaved) return;
    const nextSteps = result.safeNextSteps.map((step) =>
      step.id === stepId ? { ...step, completed: !step.completed } : step
    );
    updateInvestigation(record.id, { safeNextSteps: nextSteps });
  }

  function handleSaveNotes() {
    if (!isSaved) return;
    updateInvestigation(record.id, {
      title: title.trim() || record.title,
      notes,
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2000);
  }

  function handleDelete() {
    if (!isSaved) return;
    const confirmed = window.confirm(
      "Delete this investigation from your local workspace?"
    );
    if (!confirmed) return;
    deleteInvestigation(record.id);
    router.push("/history");
  }

  return (
    <div className="space-y-6">
      {/* Technical checks & Detected links */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Technical checks</CardTitle>
              <CardDescription>
                Rule-based · Zero external requests
              </CardDescription>
            </div>
          </CardHeader>

          <div className="divide-y divide-border-subtle">
            {result.technicalChecks.map((check) => (
              <div
                key={check.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-semibold text-ink-primary">
                    {check.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    {check.detail}
                  </p>
                </div>
                <CheckStatusBadge
                  status={check.status}
                  className="shrink-0 self-start"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="mb-3">
            <div>
              <div className="flex items-center gap-2">
                <LinkIcon width={15} height={15} className="text-blue-400" />
                <CardTitle>Detected web links (defanged)</CardTitle>
              </div>
              <CardDescription>
                Disabled to prevent accidental clicks or outbound requests.
              </CardDescription>
            </div>
          </CardHeader>

          {result.defangedLinks.length === 0 ? (
            <p className="text-xs leading-relaxed text-ink-secondary">
              No HTTP(S) web links were found inside this message.
            </p>
          ) : (
            <div className="space-y-3">
              {result.defangedLinks.map((link) => (
                <div
                  key={link.defanged}
                  className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-ink-muted">
                      {link.hostname}
                    </span>
                    <SeverityBadge level={link.concern} compact />
                  </div>
                  <p className="break-all rounded-md border border-border-subtle bg-sidebar px-2.5 py-1.5 font-mono text-[11px] text-amber-300 select-all">
                    {link.defanged}
                  </p>
                  <ul className="mt-2.5 space-y-1 text-[11px] leading-relaxed text-ink-secondary">
                    {link.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-muted" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3">
                    <Link
                      href={`/url-analysis?url=${encodeURIComponent(link.defanged)}`}
                      className={buttonClassName({
                        variant: "secondary",
                        size: "sm",
                        className: "w-full",
                      })}
                    >
                      <span>Inspect in URL Analyzer</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Safe next steps & What could not be verified */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Safe next steps</CardTitle>
              <CardDescription>
                Interactive verification checklist before moving any funds.
              </CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-2.5">
            {result.safeNextSteps.map((step) => (
              <label
                key={step.id}
                className={`flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas/70 p-3 text-xs leading-relaxed transition-colors ${
                  isSaved
                    ? "cursor-pointer hover:border-border-strong"
                    : "opacity-90"
                }`}
              >
                <input
                  type="checkbox"
                  checked={step.completed}
                  disabled={!isSaved}
                  onChange={() => handleToggleStep(step.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong bg-canvas accent-blue-500"
                />
                <span
                  className={
                    step.completed
                      ? "text-ink-muted line-through"
                      : "text-ink-primary"
                  }
                >
                  {step.label}
                </span>
              </label>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="mb-3">
            <div>
              <div className="flex items-center gap-2">
                <InfoIcon width={15} height={15} className="text-slate-300" />
                <CardTitle>What could not be verified</CardTitle>
              </div>
              <CardDescription>
                Honest boundaries — never assume unverified signals are safe.
              </CardDescription>
            </div>
          </CardHeader>

          <ul className="space-y-2 text-xs leading-relaxed text-ink-secondary">
            {result.notVerifiable.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-lg border border-border-subtle bg-canvas/60 px-3 py-2"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Official Indian reporting resources (from pitch deck) */}
          <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-3.5 text-xs">
            <p className="font-semibold text-ink-primary">
              Official reporting &amp; advisories
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a
                href="https://www.cert-in.org.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
              >
                <span>CERT-In</span>
                <ExternalLinkIcon width={12} height={12} />
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
              >
                <span>cybercrime.gov.in</span>
                <ExternalLinkIcon width={12} height={12} />
              </a>
            </div>
          </div>
        </Card>
      </div>

      {/* Case record & analyst notes */}
      <Card>
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Case record &amp; notes</CardTitle>
            <CardDescription>
              {isSaved
                ? "Rename this case or store internal callback verification notes."
                : "This scan was not saved to Investigation History (read-only view)."}
            </CardDescription>
          </div>
        </CardHeader>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="case-title"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Title
            </label>
            <input
              id="case-title"
              type="text"
              value={title}
              disabled={!isSaved}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary focus:border-blue-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="case-notes"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Analyst notes
            </label>
            <textarea
              id="case-notes"
              rows={3}
              value={notes}
              disabled={!isSaved}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Called supplier's saved phone number — confirmed bank account did not change."
              className="w-full resize-y rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveNotes}
                disabled={!isSaved}
              >
                Save Notes
              </Button>
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-risk-low">
                  <CheckCircleIcon width={14} height={14} />
                  Saved
                </span>
              )}
            </div>

            {isSaved && (
              <Button variant="danger" size="sm" onClick={handleDelete}>
                <TrashIcon width={14} height={14} />
                <span>Delete</span>
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
