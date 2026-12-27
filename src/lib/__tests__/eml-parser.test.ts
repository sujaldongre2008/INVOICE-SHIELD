import { describe, expect, it } from "vitest";
import { extractEmailAddress, parseEmailFile } from "@/lib/eml-parser";

describe("Local .eml and .txt parser", () => {
  it("extracts bare email address from display name headers", () => {
    expect(
      extractEmailAddress('"Northstar Billing" <Billing@Northstar-Supp1ies.XYZ>')
    ).toBe("billing@northstar-supp1ies.xyz");
    expect(extractEmailAddress("receipts@harborpos-example.com")).toBe(
      "receipts@harborpos-example.com"
    );
  });

  it("parses folded headers and Authentication-Results from raw .eml", () => {
    const rawEml = [
      'From: "Northstar Supplies" <billing@northstar-supp1ies.xyz>',
      "Reply-To: accounts@gmail.com",
      "Subject: URGENT: Updated Bank Details",
      " for Invoice #INV-88412",
      "Authentication-Results: mx.example.com;",
      " spf=fail (sender IP is 198.51.100.42);",
      " dkim=none;",
      " dmarc=fail action=reject",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Please redirect all wire transfers immediately.",
    ].join("\r\n");

    const parsed = parseEmailFile(rawEml);
    expect(parsed.sender).toBe("billing@northstar-supp1ies.xyz");
    expect(parsed.replyTo).toBe("accounts@gmail.com");
    expect(parsed.subject).toBe(
      "URGENT: Updated Bank Details for Invoice #INV-88412"
    );
    expect(parsed.headers.hasAuthHeaders).toBe(true);
    expect(parsed.headers.spf).toBe("fail");
    expect(parsed.headers.dkim).toBe("none");
    expect(parsed.headers.dmarc).toBe("fail");
    expect(parsed.body).toBe("Please redirect all wire transfers immediately.");
    expect(parsed.truncated).toBe(false);
  });

  it("extracts text/plain part from multipart MIME and decodes quoted-printable", () => {
    const multipart = [
      "From: billing@vendor-example.com",
      "Subject: Invoice Notice",
      'Content-Type: multipart/alternative; boundary="b123"',
      "",
      "--b123",
      "Content-Type: text/plain; charset=utf-8",
      "Content-Transfer-Encoding: quoted-printable",
      "",
      "Amount due=3A $1,200.00. Pay via https://vendor-example.com/pay",
      "--b123",
      "Content-Type: text/html; charset=utf-8",
      "",
      "<html><body><p>HTML fallback</p></body></html>",
      "--b123--",
    ].join("\n");

    const parsed = parseEmailFile(multipart);
    expect(parsed.sender).toBe("billing@vendor-example.com");
    expect(parsed.body).toBe(
      "Amount due: $1,200.00. Pay via https://vendor-example.com/pay"
    );
    expect(parsed.headers.hasAuthHeaders).toBe(false);
    expect(parsed.headers.spf).toBe("not_verifiable");
  });

  it("leaves plain .txt messages intact with auth marked not_verifiable", () => {
    const plain = [
      "Dear Accounts Payable,",
      "",
      "Please pay invoice #901 before Friday.",
    ].join("\n");

    const parsed = parseEmailFile(plain);
    expect(parsed.sender).toBe("");
    expect(parsed.subject).toBe("");
    expect(parsed.body).toBe(plain);
    expect(parsed.headers.hasAuthHeaders).toBe(false);
    expect(parsed.headers.dmarc).toBe("not_verifiable");
  });

  it("uses Received-SPF when Authentication-Results header is absent", () => {
    const raw = [
      "From: receipts@harborpos-example.com",
      "Received-SPF: pass (domain designates permitted sender)",
      "",
      "Your April receipt is ready.",
    ].join("\n");

    const parsed = parseEmailFile(raw);
    expect(parsed.headers.hasAuthHeaders).toBe(true);
    expect(parsed.headers.spf).toBe("pass");
    expect(parsed.headers.dkim).toBe("not_verifiable");
  });
});
