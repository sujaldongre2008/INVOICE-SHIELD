import { describe, expect, it } from "vitest";
import { escapeCsvCell, maskSenderEmail } from "@/lib/exporters";

describe("Exporter security & edge cases", () => {
  it("neutralizes all OWASP spreadsheet formula prefixes", () => {
    for (const prefix of ["=", "+", "-", "@", "\t", "\r"]) {
      const escaped = escapeCsvCell(`${prefix}PAYLOAD`);
      expect(escaped.startsWith(`"'`) || escaped.startsWith(`'`)).toBe(true);
    }
  });

  it("handles short, empty, and unusual email strings during masking", () => {
    expect(maskSenderEmail("")).toBe("");
    expect(maskSenderEmail("a@example.com")).toBe("a***@example.com");
    expect(maskSenderEmail("@example.com")).toBe("@example.com");
    expect(maskSenderEmail("billing@")).toBe("billing@");
  });
});
