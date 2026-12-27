import { describe, expect, it } from "vitest";
import {
  defangUrl,
  extractUrlsFromText,
  getBaseDomain,
  isIpHostname,
  parseUrlStatically,
  refangUrl,
} from "@/lib/url-utils";

describe("Safe static URL parser and defanger", () => {
  it("defangs and refangs URLs consistently", () => {
    const raw =
      "http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm";
    const defanged = defangUrl(raw);
    expect(defanged).toBe(
      "hxxp://pay-northstar[.]billing-verify[.]xyz/invoice/88412?redirect=confirm"
    );
    expect(refangUrl(defanged)).toBe(raw);
  });

  it("extracts unique URLs and strips trailing sentence punctuation", () => {
    const text = [
      "Pay here: http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm.",
      "Duplicate: http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
      "Or see (hxxps://bit.ly/3xInvHold904).",
    ].join(" ");

    expect(extractUrlsFromText(text)).toEqual([
      "http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
      "hxxps://bit.ly/3xInvHold904",
    ]);
  });

  it("statically parses IP host, port, and '@' trick without network access", () => {
    const parsed = parseUrlStatically(
      "hxxp://198.51.100.42:8080/secure-login@trusted-bank.com"
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.hostname).toBe("198.51.100.42");
    expect(parsed?.port).toBe("8080");
    expect(parsed?.isHttps).toBe(false);
    expect(parsed?.isIpHost).toBe(true);
    expect(parsed?.hasAtSymbol).toBe(true);
    expect(parsed?.defanged).toContain("198[.]51[.]100[.]42:8080");
  });

  it("rejects unsafe non-HTTP(S) schemes", () => {
    expect(parseUrlStatically("javascript:alert(1)")).toBeNull();
    expect(parseUrlStatically("data:text/html,<h1>hi</h1>")).toBeNull();
    expect(parseUrlStatically("file:///etc/passwd")).toBeNull();
  });

  it("computes base domains including multi-part TLDs", () => {
    expect(getBaseDomain("invoices.harborpos-example.com")).toBe(
      "harborpos-example.com"
    );
    expect(getBaseDomain("billing.acme.co.in")).toBe("acme.co.in");
    expect(isIpHostname("198.51.100.42")).toBe(true);
    expect(isIpHostname("[2001:db8::1]")).toBe(true);
    expect(isIpHostname("harborpos-example.com")).toBe(false);
  });
});
