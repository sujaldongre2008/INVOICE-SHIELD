import { describe, expect, it } from "vitest";
import { inspectSenderAndHeaders } from "@/lib/rules/sender-rules";

describe("Sender and SPF/DKIM/DMARC rules", () => {
  it("flags homoglyph lookalike sender and .xyz TLD", () => {
    const res = inspectSenderAndHeaders({
      sender: "billing@northstar-supp1ies.xyz",
      subject: "URGENT: Updated Bank Details",
      body: "Reply to billing@northstar-supp1ies.xyz",
    });

    const senderCheck = res.checks.find((c) => c.id === "tc-sender-pattern");
    expect(senderCheck?.status).toBe("alert");
    expect(senderCheck?.detail).toContain("lookalike");
    expect(senderCheck?.detail).toContain(".xyz");

    const authCheck = res.checks.find((c) => c.id === "tc-auth-headers");
    expect(authCheck?.status).toBe("not_verifiable");
    expect(res.notVerifiable.length).toBeGreaterThan(0);
    expect(res.riskScore).toBeGreaterThanOrEqual(5);
  });

  it("flags free-mail provider on billing/customs messages as caution", () => {
    const res = inspectSenderAndHeaders({
      sender: "dispatch.alerts@outlook.com",
      subject: "Customs clearance fee",
      body: "Your parcel requires a fee.",
    });

    const senderCheck = res.checks.find((c) => c.id === "tc-sender-pattern");
    expect(senderCheck?.status).toBe("caution");
    expect(senderCheck?.ruleId).toBe("SENDER_FREE_PROVIDER");
  });

  it("flags Reply-To mismatch and SPF/DMARC failure", () => {
    const res = inspectSenderAndHeaders({
      sender: "accounts@vendor-example.com",
      body: "Please contact help@other-domain.net to pay.",
      headers: {
        from: "accounts@vendor-example.com",
        replyTo: "attacker@gmail.com",
        spf: "fail",
        dkim: "none",
        dmarc: "fail",
        hasAuthHeaders: true,
      },
    });

    expect(
      res.checks.find((c) => c.id === "tc-reply-to")?.status
    ).toBe("alert");
    expect(
      res.checks.find((c) => c.id === "tc-body-domain")?.status
    ).toBe("caution");
    expect(
      res.checks.find((c) => c.id === "tc-auth-headers")?.status
    ).toBe("alert");
  });

  it("marks clean corporate sender and passing headers as pass", () => {
    const res = inspectSenderAndHeaders({
      sender: "receipts@harborpos-example.com",
      body: "Your April subscription receipt is available.",
      headers: {
        from: "receipts@harborpos-example.com",
        spf: "pass",
        dkim: "pass",
        dmarc: "pass",
        hasAuthHeaders: true,
      },
    });

    expect(
      res.checks.find((c) => c.id === "tc-sender-pattern")?.status
    ).toBe("pass");
    expect(
      res.checks.find((c) => c.id === "tc-auth-headers")?.status
    ).toBe("pass");
    expect(res.riskScore).toBe(0);
  });
});
