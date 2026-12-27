import { describe, expect, it } from "vitest";
import { parseEmailFile } from "@/lib/eml-parser";
import { applyQuoteGate } from "@/lib/quote-gate";
import { runOfflineRulesAnalysis } from "@/lib/rules/message-rules";
import { inspectUrlOffline } from "@/lib/rules/url-rules";
import { SAMPLE_MESSAGES, SAMPLE_URLS } from "@/lib/samples";

const BENIGN_BUSINESS_EMAILS = [
  {
    name: "Routine utility bill",
    sender: "billing@citypower-example.com",
    subject: "Monthly electricity statement — April 2026",
    body: [
      "Hello Harborview Team,",
      "Your monthly statement (#CP-2026-04) is ready in your account portal.",
      "Amount scheduled for auto-pay on May 5, 2026: $142.30.",
      "No action is needed unless you have questions.",
      "View statement: https://portal.citypower-example.com/statements/2026-04",
    ].join("\n"),
  },
  {
    name: "Wholesale order confirmation",
    sender: "orders@freshbean-example.org",
    subject: "Order confirmed (#FB-5521)",
    body: [
      "Thank you for your order!",
      "We received your order #FB-5521 for 12 bags of espresso roast.",
      "Estimated delivery: Tuesday, April 28, 2026.",
      "Track directly in your saved vendor account anytime.",
    ].join("\n"),
  },
  {
    name: "Paid SaaS receipt",
    sender: "receipts@harborpos-example.com",
    subject: "Receipt for your HarborPOS plan",
    body: SAMPLE_MESSAGES[2].body,
  },
  {
    name: "Bookkeeper meeting reminder",
    sender: "maya@ledgerbooks-example.com",
    subject: "Quick check-in on Q2 bookkeeping notes",
    body: [
      "Hi team,",
      "Whenever you have a free moment this week, let's review the April receipts folder.",
      "Nothing urgent — feel free to reply with a time that works.",
    ].join("\n"),
  },
];

describe("Layer 1 end-to-end integration & false-alarm suite", () => {
  it("runs raw .eml parsing directly into offline rules and flags spoofed auth headers", () => {
    const rawEml = [
      'From: "Northstar Accounts" <billing@northstar-supp1ies.xyz>',
      "Reply-To: wire-desk@gmail.com",
      "Subject: URGENT: Updated Bank Details for #INV-9901",
      "Authentication-Results: mx.example.com; spf=fail; dkim=fail; dmarc=fail",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Our primary operating account is currently under audit.",
      "All wire transfers and ACH payments must be redirected immediately to our new beneficiary account.",
      "Do not call our main office regarding this change.",
      "Confirm at http://pay-northstar.billing-verify.xyz/invoice/9901?redirect=confirm",
    ].join("\r\n");

    const parsed = parseEmailFile(rawEml);
    const analysis = runOfflineRulesAnalysis({
      sender: parsed.sender,
      subject: parsed.subject,
      body: parsed.body,
      headers: parsed.headers,
    });

    expect(analysis.concern).toBe("high");
    expect(
      analysis.technicalChecks.find((c) => c.id === "tc-auth-headers")?.status
    ).toBe("alert");
    expect(
      analysis.technicalChecks.find((c) => c.id === "tc-reply-to")?.status
    ).toBe("alert");
    expect(
      analysis.defangedLinks.every((l) => l.defanged.startsWith("hxxp"))
    ).toBe(true);
    expect(analysis.defangedLinks[0].defanged).not.toContain("http://");
  });

  it("produces zero high-concern false alarms on benign small-business emails", () => {
    for (const email of BENIGN_BUSINESS_EMAILS) {
      const analysis = runOfflineRulesAnalysis({
        sender: email.sender,
        subject: email.subject,
        body: email.body,
      });

      expect(analysis.concern).toBe("low");
      expect(analysis.inlineHighlights).toHaveLength(0);
      expect(
        analysis.technicalChecks.some((c) => c.status === "alert")
      ).toBe(false);
    }
  });

  it("combines offline rules with Quote Gate to keep real AI quotes and drop fake ones", () => {
    const sample = SAMPLE_MESSAGES[0];
    const offline = runOfflineRulesAnalysis({
      sender: sample.sender,
      subject: sample.subject,
      body: sample.body,
    });

    const gate = applyQuoteGate(
      sample.body,
      [
        {
          quote: "Amount Due: $18,450.00",
          category: "general_observation",
          concern: "medium",
          explanation: "High-value invoice amount raises financial impact.",
        },
        {
          quote: "Wire $99,999.00 to Cayman account today",
          category: "bank_detail_change",
          concern: "high",
          explanation: "Completely fabricated quote by an LLM.",
        },
        {
          // Duplicate of a quote already caught by Layer 1 rules
          quote:
            "Do not call our main office regarding this change while the audit is underway.",
          category: "threat_coercion",
          concern: "high",
          explanation: "Duplicate rule quote.",
        },
      ],
      { existingQuotes: offline.evidenceQuotes }
    );

    expect(gate.verifiedQuotes).toHaveLength(1);
    expect(gate.verifiedQuotes[0].quote).toBe("Amount Due: $18,450.00");
    expect(gate.droppedCount).toBe(1);
    expect(gate.droppedQuotes[0]).toContain("$99,999.00");
  });

  it("guarantees every defanged URL from samples is non-clickable", () => {
    for (const sampleUrl of SAMPLE_URLS) {
      const inspected = inspectUrlOffline(sampleUrl.url);
      expect(inspected).not.toBeNull();
      expect(inspected?.defanged).toMatch(/^hxxps?:\/\//);
      expect(inspected?.defanged).not.toMatch(/^https?:\/\//);
    }
  });

  it("handles blank sender, CRLF text, and non-HTTP schemes safely", () => {
    const analysis = runOfflineRulesAnalysis({
      body: "Hello,\r\nPlease check javascript:alert(1) and respond soon.\r\n",
    });

    expect(analysis.defangedLinks).toHaveLength(0);
    expect(
      analysis.technicalChecks.find((c) => c.id === "tc-sender-pattern")?.status
    ).toBe("not_verifiable");
    expect(
      analysis.technicalChecks.find((c) => c.id === "tc-auth-headers")?.status
    ).toBe("not_verifiable");
  });
});
