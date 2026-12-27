import { z } from "zod";
import {
  InvestigationRecordSchema,
  UrlCheckRecordSchema,
  WorkspacePreferencesSchema,
  type InvestigationRecord,
  type UrlCheckRecord,
  type WorkspacePreferences,
} from "@/lib/schemas";

export const BACKUP_SCHEMA_VERSION = 1;

export const WorkspaceBackupSchema = z.object({
  version: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: z.string().min(1),
  investigations: z.array(InvestigationRecordSchema),
  urlChecks: z.array(UrlCheckRecordSchema).default([]),
  preferences: WorkspacePreferencesSchema.optional(),
});
export type WorkspaceBackup = z.infer<typeof WorkspaceBackupSchema>;

/**
 * Masks the local-part of an email address for redacted PDF/report exports.
 * Example: "billing@northstar-supp1ies.xyz" -> "b***@northstar-supp1ies.xyz"
 */
export function maskSenderEmail(sender: string): string {
  const trimmed = sender.trim();
  const atIdx = trimmed.lastIndexOf("@");
  if (atIdx <= 0 || atIdx === trimmed.length - 1) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection
 * (OWASP: prefixes values starting with =, +, -, @, tab, or CR with `'`).
 */
export function escapeCsvCell(value: string | number): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  if (/[",\n\r]/.test(escaped)) {
    return `"${escaped}"`;
  }
  return escaped;
}

export function exportInvestigationsCsv(
  records: InvestigationRecord[],
  options: { maskSender?: boolean } = {}
): string {
  const headers = [
    "ID",
    "Title",
    "Sender",
    "Subject",
    "Concern",
    "Source",
    "Evidence Count",
    "Links Count",
    "Created At",
    "Notes",
  ];

  const rows = records.map((rec) => {
    const senderValue = options.maskSender
      ? maskSenderEmail(rec.sender)
      : rec.sender;
    return [
      rec.id,
      rec.title,
      senderValue,
      rec.subject,
      rec.result.concern,
      rec.source,
      rec.result.evidenceQuotes.length,
      rec.result.defangedLinks.length,
      rec.createdAt,
      rec.notes,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

export function exportWorkspaceBackupJson(data: {
  investigations: InvestigationRecord[];
  urlChecks: UrlCheckRecord[];
  preferences: WorkspacePreferences;
}): string {
  const backup: WorkspaceBackup = {
    version: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    investigations: data.investigations,
    urlChecks: data.urlChecks,
    preferences: data.preferences,
  };
  return JSON.stringify(backup, null, 2);
}

export function parseWorkspaceBackupJson(
  raw: string
): { ok: true; data: WorkspaceBackup } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Backup file is not valid JSON." };
  }

  const validated = WorkspaceBackupSchema.safeParse(parsed);
  if (!validated.success) {
    const issue = validated.error.issues[0];
    return {
      ok: false,
      error: issue
        ? `Invalid backup format (${issue.path.join(".") || "root"}): ${issue.message}`
        : "Backup file does not match InvoiceShield v1 schema.",
    };
  }

  return { ok: true, data: validated.data };
}

export const DB_SCHEMA_BLUEPRINT_SQL = `-- InvoiceShield PostgreSQL Schema Blueprint
-- Matches src/lib/repository.ts (InvestigationRepository interface)
-- Designed for easy migration from localStorage to PostgreSQL / Supabase.

CREATE TABLE IF NOT EXISTS workspace_preferences (
  id TEXT PRIMARY KEY DEFAULT 'default',
  organization_name TEXT NOT NULL,
  reviewer_name TEXT NOT NULL,
  default_history_filter TEXT NOT NULL CHECK (default_history_filter IN ('all', 'high', 'medium', 'low')),
  retention_policy TEXT NOT NULL CHECK (retention_policy IN ('30d', '90d', '365d', 'manual')),
  auto_save_scans BOOLEAN NOT NULL DEFAULT TRUE,
  mask_sender_in_pdf BOOLEAN NOT NULL DEFAULT FALSE,
  include_not_verifiable_in_pdf BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investigations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL CHECK (source IN ('gemini', 'offline-fallback', 'sample')),
  concern TEXT NOT NULL CHECK (concern IN ('low', 'medium', 'high')),
  has_eml_headers BOOLEAN NOT NULL DEFAULT FALSE,
  headers_json JSONB,
  result_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_investigations_created_at
  ON investigations (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_investigations_concern
  ON investigations (concern);

CREATE TABLE IF NOT EXISTS url_checks (
  id TEXT PRIMARY KEY,
  input_url TEXT NOT NULL,
  defanged_url TEXT NOT NULL,
  concern TEXT NOT NULL CHECK (concern IN ('low', 'medium', 'high')),
  summary TEXT NOT NULL,
  ai_explanation TEXT,
  link_json JSONB NOT NULL,
  not_verifiable_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL CHECK (source IN ('gemini', 'offline-fallback', 'sample')),
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_url_checks_checked_at
  ON url_checks (checked_at DESC);
`;

export function triggerBrowserDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
