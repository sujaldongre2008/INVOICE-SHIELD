import { describe, expect, it } from "vitest";
import {
  AnalyzeMessageRequestSchema,
  DEFAULT_WORKSPACE_PREFERENCES,
  InvestigationRecordSchema,
  MAX_MESSAGE_LENGTH,
  UrlCheckRecordSchema,
  WorkspacePreferencesSchema,
} from "@/lib/schemas";

describe("Core domain Zod schemas", () => {
  it("validates default workspace preferences", () => {
    const parsed = WorkspacePreferencesSchema.parse(
      DEFAULT_WORKSPACE_PREFERENCES
    );
    expect(parsed.retentionPolicy).toBe("90d");
    expect(parsed.includeNotVerifiableInPdf).toBe(true);
  });

  it("rejects empty or oversized message bodies", () => {
    expect(
      AnalyzeMessageRequestSchema.safeParse({ body: "   " }).success
    ).toBe(false);

    expect(
      AnalyzeMessageRequestSchema.safeParse({
        body: "a".repeat(MAX_MESSAGE_LENGTH + 1),
      }).success
    ).toBe(false);

    const valid = AnalyzeMessageRequestSchema.parse({
      sender: "billing@northstar-supp1ies.xyz",
      body: "Please update our bank routing number today.",
    });
    expect(valid.includeAi).toBe(true);
    expect(valid.subject).toBe("");
  });

  it("validates a complete InvestigationRecord", () => {
    const record = {
      id: "demo-inv-101",
      title: "Northstar Supplies Bank Diversion Notice",
      sender: "billing@northstar-supp1ies.xyz",
      subject: "URGENT: Updated Bank Details",
      body: "All wire transfers must be redirected immediately.",
      notes: "Escalated for callback verification.",
      source: "sample",
      createdAt: "2026-04-18T19:52:00.000Z",
      updatedAt: "2026-04-18T19:52:00.000Z",
      hasEmlHeaders: false,
      result: {
        concern: "high",
        headline: "Hold payment and verify independently",
        summary: "Requests urgent wire redirection to a new beneficiary.",
        aiDisclaimer: "AI opinion · Not cryptographic proof",
        indicators: [
          {
            category: "bank_detail_change",
            label: "Bank detail change",
            concern: "high",
            explanation: "Asks to change established payment destination.",
            evidenceCount: 1,
          },
        ],
        evidenceQuotes: [
          {
            id: "q1",
            quote: "All wire transfers must be redirected immediately.",
            category: "bank_detail_change",
            concern: "high",
            explanation: "Direct payment diversion instruction.",
            source: "rule",
            verified: true,
          },
        ],
        droppedQuotesCount: 0,
        technicalChecks: [
          {
            id: "c1",
            label: "Email authentication (SPF/DKIM/DMARC)",
            status: "not_verifiable",
            detail: "Upload a raw .eml file to inspect authentication headers.",
            ruleId: "AUTH_HEADERS_MISSING",
          },
        ],
        defangedLinks: [],
        inlineHighlights: [
          {
            id: "h1",
            index: 1,
            start: 0,
            end: 50,
            text: "All wire transfers must be redirected immediately.",
            category: "bank_detail_change",
            concern: "high",
            title: "Bank detail change",
            explanation: "Direct payment diversion instruction.",
            source: "rule",
          },
        ],
        safeNextSteps: [
          {
            id: "s1",
            label: "Call the supplier using a saved phone number.",
            completed: false,
          },
        ],
        notVerifiable: ["SPF/DKIM/DMARC headers not supplied."],
        source: "sample",
        analyzedAt: "2026-04-18T19:52:00.000Z",
      },
    };

    expect(InvestigationRecordSchema.safeParse(record).success).toBe(true);
  });

  it("validates a UrlCheckRecord", () => {
    const record = {
      id: "url-1",
      inputUrl: "hxxp://198.51.100.42:8080/login@trusted-bank.com",
      link: {
        original: "http://198.51.100.42:8080/login@trusted-bank.com",
        defanged: "hxxp://198[.]51[.]100[.]42:8080/login@trusted-bank[.]com",
        hostname: "198.51.100.42",
        protocol: "http:",
        isHttps: false,
        isIpHost: true,
        isShortener: false,
        hasAtSymbol: true,
        suspiciousTld: false,
        concern: "high",
        reasons: ["Uses a numeric IP address host", "Contains '@' symbol"],
      },
      concern: "high",
      summary: "Static URL inspection flagged high-risk structural patterns.",
      notVerifiable: ["Destination page content was never fetched."],
      source: "offline-fallback",
      checkedAt: "2026-04-18T19:52:00.000Z",
    };

    expect(UrlCheckRecordSchema.safeParse(record).success).toBe(true);
  });
});
