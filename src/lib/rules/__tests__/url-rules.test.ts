import { describe, expect, it } from "vitest";
import { inspectUrlOffline } from "@/lib/rules/url-rules";
import { SAMPLE_URLS } from "@/lib/samples";

describe("Offline URL risk heuristic checks", () => {
  it("matches expected concern levels for all 4 fictional sample URLs", () => {
    for (const sample of SAMPLE_URLS) {
      const result = inspectUrlOffline(sample.url);
      expect(result).not.toBeNull();
      expect(result?.concern).toBe(sample.expectedConcern);
      expect(result?.defanged.startsWith("hxxp")).toBe(true);
    }
  });

  it("flags punycode homoglyph domains and non-standard ports", () => {
    const result = inspectUrlOffline("http://xn--pypal-4ve.com:8443/login");
    expect(result).not.toBeNull();
    expect(result?.concern).toBe("high");
    expect(result?.reasons.some((r) => r.includes("punycode"))).toBe(true);
    expect(result?.reasons.some((r) => r.includes(":8443"))).toBe(true);
  });

  it("flags domain mismatch when senderDomain differs from link base domain", () => {
    const result = inspectUrlOffline("https://portal-billing.example.net/pay", {
      senderDomain: "northstar-supplies.com",
    });
    expect(result).not.toBeNull();
    expect(
      result?.reasons.some((r) => r.includes("differs from sender domain"))
    ).toBe(true);
  });

  it("returns null for unsafe non-HTTP(S) schemes", () => {
    expect(inspectUrlOffline("javascript:alert(1)")).toBeNull();
    expect(inspectUrlOffline("   ")).toBeNull();
  });
});
