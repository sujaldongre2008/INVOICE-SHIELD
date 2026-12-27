"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PageHeader } from "@/components/workspace/page-header";
import {
  AlertTriangleIcon,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
  DownloadIcon,
  RefreshIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/ui";
import {
  DB_SCHEMA_BLUEPRINT_SQL,
  exportWorkspaceBackupJson,
  parseWorkspaceBackupJson,
  triggerBrowserDownload,
} from "@/lib/exporters";
import type {
  HistoryFilter,
  RetentionPolicy,
  WorkspacePreferences,
} from "@/lib/schemas";
import { useWorkspaceStore } from "@/lib/workspace-store";

function PreferencesForm({
  initial,
  onSave,
}: {
  initial: WorkspacePreferences;
  onSave: (prefs: WorkspacePreferences) => void;
}) {
  const [organizationName, setOrganizationName] = useState(
    initial.organizationName
  );
  const [reviewerName, setReviewerName] = useState(initial.reviewerName);
  const [defaultHistoryFilter, setDefaultHistoryFilter] =
    useState<HistoryFilter>(initial.defaultHistoryFilter);
  const [retentionPolicy, setRetentionPolicy] = useState<RetentionPolicy>(
    initial.retentionPolicy
  );
  const [autoSaveScans, setAutoSaveScans] = useState(initial.autoSaveScans);
  const [maskSenderInPdf, setMaskSenderInPdf] = useState(
    initial.maskSenderInPdf
  );
  const [includeNotVerifiableInPdf, setIncludeNotVerifiableInPdf] = useState(
    initial.includeNotVerifiableInPdf
  );
  const [savedNotice, setSavedNotice] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({
      organizationName: organizationName.trim() || initial.organizationName,
      reviewerName: reviewerName.trim() || initial.reviewerName,
      defaultHistoryFilter,
      retentionPolicy,
      autoSaveScans,
      maskSenderInPdf,
      includeNotVerifiableInPdf,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  }

  return (
    <Card>
      <CardHeader className="mb-4">
        <div>
          <CardTitle>Workspace &amp; reporting preferences</CardTitle>
          <CardDescription>
            Customize PDF report headers, default History filter, and redaction
            defaults.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pref-org"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Business / organization name
            </label>
            <input
              id="pref-org"
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pref-reviewer"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Reviewer display name
            </label>
            <input
              id="pref-reviewer"
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pref-filter"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Default history filter
            </label>
            <select
              id="pref-filter"
              value={defaultHistoryFilter}
              onChange={(e) =>
                setDefaultHistoryFilter(e.target.value as HistoryFilter)
              }
              className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All concern levels</option>
              <option value="high">High concern only</option>
              <option value="medium">Medium concern only</option>
              <option value="low">Low concern only</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-retention"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              Target retention policy (note)
            </label>
            <select
              id="pref-retention"
              value={retentionPolicy}
              onChange={(e) =>
                setRetentionPolicy(e.target.value as RetentionPolicy)
              }
              className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary focus:border-blue-500 focus:outline-none"
            >
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
              <option value="365d">365 days</option>
              <option value="manual">Keep until manually deleted</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border-subtle pt-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={autoSaveScans}
              onChange={(e) => setAutoSaveScans(e.target.checked)}
              className="h-4 w-4 rounded border-border-strong bg-canvas accent-blue-500"
            />
            <span>Automatically save completed scans to Investigation History</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={maskSenderInPdf}
              onChange={(e) => setMaskSenderInPdf(e.target.checked)}
              className="h-4 w-4 rounded border-border-strong bg-canvas accent-blue-500"
            />
            <span>Mask sender email local-part in exported PDFs &amp; CSVs</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={includeNotVerifiableInPdf}
              onChange={(e) => setIncludeNotVerifiableInPdf(e.target.checked)}
              className="h-4 w-4 rounded border-border-strong bg-canvas accent-blue-500"
            />
            <span>
              Include &ldquo;What could not be verified&rdquo; section in PDF
              exports
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" variant="primary" size="sm">
            Save Preferences
          </Button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-risk-low">
              <CheckCircleIcon width={14} height={14} />
              Preferences saved
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}

export function SettingsClient() {
  const {
    investigations,
    urlChecks,
    preferences,
    savePreferences,
    replaceAllInvestigations,
    saveUrlCheck,
    clearInvestigations,
    clearUrlChecks,
    restoreSampleDemoCases,
  } = useWorkspaceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function showStatus(type: "success" | "error", text: string) {
    setStatusMessage({ type, text });
    window.setTimeout(() => setStatusMessage(null), 3500);
  }

  function handleExportJson() {
    const json = exportWorkspaceBackupJson({
      investigations,
      urlChecks,
      preferences,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      `invoiceshield-backup-${stamp}.json`,
      json,
      "application/json"
    );
    showStatus("success", "Full workspace backup exported as JSON.");
  }

  function handleDownloadSchema() {
    triggerBrowserDownload(
      "invoiceshield-schema.sql",
      DB_SCHEMA_BLUEPRINT_SQL,
      "text/sql;charset=utf-8;"
    );
    showStatus("success", "PostgreSQL schema blueprint downloaded.");
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseWorkspaceBackupJson(text);
      if (!parsed.ok) {
        showStatus("error", parsed.error);
        return;
      }

      replaceAllInvestigations(parsed.data.investigations);
      for (const check of parsed.data.urlChecks) {
        saveUrlCheck(check);
      }
      if (parsed.data.preferences) {
        savePreferences(parsed.data.preferences);
      }
      showStatus(
        "success",
        `Imported ${parsed.data.investigations.length} investigation(s) and ${parsed.data.urlChecks.length} URL check(s).`
      );
    } catch {
      showStatus("error", "Could not read backup file.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleRestoreDemos() {
    restoreSampleDemoCases();
    showStatus("success", "Restored 3 fictional sample demo cases.");
  }

  function handleClearAll() {
    const ok = window.confirm(
      "Clear all saved investigations and URL checks from this browser?"
    );
    if (!ok) return;
    clearInvestigations();
    clearUrlChecks();
    showStatus("success", "Cleared all saved investigations and URL checks.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        section="Settings"
        title="Settings"
        description="Configure reporting preferences, export or restore local backups, and download the database-ready SQL blueprint."
      />

      {statusMessage && (
        <div
          role={statusMessage.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMessage.type === "error"
              ? "border-red-500/35 bg-red-500/10 text-red-200"
              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          {statusMessage.type === "error" ? (
            <AlertTriangleIcon width={15} height={15} />
          ) : (
            <CheckCircleIcon width={15} height={15} />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <PreferencesForm
        key={JSON.stringify(preferences)}
        initial={preferences}
        onSave={savePreferences}
      />

      {/* Data storage & portability */}
      <Card>
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Data storage &amp; portability</CardTitle>
            <CardDescription>
              Currently stored locally behind the{" "}
              <code className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-slate-200">
                InvestigationRepository
              </code>{" "}
              interface (ready for PostgreSQL or Firestore).{" "}
              <strong className="text-ink-primary">
                {investigations.length}
              </strong>{" "}
              investigation record(s) and{" "}
              <strong className="text-ink-primary">{urlChecks.length}</strong>{" "}
              URL check(s) saved.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <DownloadIcon width={14} height={14} />
            <span>Export Full Backup (JSON)</span>
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
            aria-label="Import backup JSON file"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon width={14} height={14} />
            <span>Import Backup (JSON)</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={handleDownloadSchema}>
            <DownloadIcon width={14} height={14} />
            <span>Download DB Schema Blueprint</span>
          </Button>
        </div>
      </Card>

      {/* Reset & cleanup */}
      <Card className="border-red-500/20">
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Reset &amp; cleanup</CardTitle>
            <CardDescription>
              Restore the 3 fictional sample demo cases or clear all saved
              records in this browser.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleRestoreDemos}>
            <RefreshIcon width={14} height={14} />
            <span>Restore Sample Demo Cases</span>
          </Button>
          <Button variant="danger" size="sm" onClick={handleClearAll}>
            <TrashIcon width={14} height={14} />
            <span>Clear All Saved Investigations</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
