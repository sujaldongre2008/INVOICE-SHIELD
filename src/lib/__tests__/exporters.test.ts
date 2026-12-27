import { describe, expect, it } from "vitest";
import {
  DB_SCHEMA_BLUEPRINT_SQL,
  escapeCsvCell,
  exportInvestigationsCsv,
  exportWorkspaceBackupJson,
  maskSenderEmail,
  parseWorkspaceBackupJson,
} from "@/lib/exporters";
import { SEED_INVESTIGATIONS } from "@/lib/samples";
import { DEFAULT_WORKSPACE_PREFERENCES } from "@/lib/schemas";

describe("CSV, JSON backup, and DB schema exporters", () => {
  it("masks sender email local-parts cleanly", () => {
    expect(maskSenderEmail("billing@northstar-supp1ies.xyz")).toBe(
      "b***@northstar-supp1ies.xyz"
    );
    expect(maskSenderEmail("no-domain")).toBe("no-domain");
  });

  it("escapes CSV cells and neutralizes formula injection", () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell("+1234")).toBe("'+1234");
    expect(escapeCsvCell("plain, text")).toBe('"plain, text"');
  });

  it("exports History CSV with headers, row counts, and optional sender masking", () => {
    const csv = exportInvestigationsCsv(SEED_INVESTIGATIONS, {
      maskSender: true,
    });
    const lines = csv.split("\n");
    expect(lines[0]).toBe(
      "ID,Title,Sender,Subject,Concern,Source,Evidence Count,Links Count,Created At,Notes"
    );
    expect(lines).toHaveLength(4);
    expect(csv).toContain("b***@northstar-supp1ies.xyz");
    expect(csv).not.toContain("billing@northstar-supp1ies.xyz");
  });

  it("round-trips workspace JSON backups and rejects invalid JSON/schema", () => {
    const json = exportWorkspaceBackupJson({
      investigations: SEED_INVESTIGATIONS,
      urlChecks: [],
      preferences: DEFAULT_WORKSPACE_PREFERENCES,
    });

    const parsed = parseWorkspaceBackupJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.version).toBe(1);
      expect(parsed.data.investigations).toHaveLength(3);
    }

    expect(parseWorkspaceBackupJson("{bad").ok).toBe(false);
    expect(parseWorkspaceBackupJson('{"version": 99}').ok).toBe(false);
  });

  it("ships a valid PostgreSQL schema blueprint covering all repository tables", () => {
    expect(DB_SCHEMA_BLUEPRINT_SQL).toContain("CREATE TABLE IF NOT EXISTS investigations");
    expect(DB_SCHEMA_BLUEPRINT_SQL).toContain("CREATE TABLE IF NOT EXISTS url_checks");
    expect(DB_SCHEMA_BLUEPRINT_SQL).toContain(
      "CREATE TABLE IF NOT EXISTS workspace_preferences"
    );
  });
});
