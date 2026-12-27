import { describe, expect, it } from "vitest";
import { runOfflineRulesAnalysis } from "@/lib/rules/message-rules";
import { SAMPLE_MESSAGES } from "@/lib/samples";

describe("Layer 1 message heuristic rules & inline highlights", () => {
  it("classifies all 3 fictional sample messages accurately with zero false alarms", () => {
    for (const sample of SAMPLE_MESSAGES) {
      const output = runOfflineRulesAnalysis({
        sender: sample.sender,
        subject: sample.subject,
        body: sample.body,
      });

      expect(output.concern).toBe(sample.expectedConcern);

      // Every inline highlight must be strictly verbatim and non-overlapping
      const sorted = [...output.inlineHighlights].sort((a, b) => a.start - b.start);
      for (let i = 0; i < sorted.length; i += 1) {
        const hl = sorted[i];
        expect(hl.index).toBe(i + 1);
        expect(sample.body.slice(hl.start, hl.end)).toBe(hl.text);
        if (i > 0) {
          expect(hl.start).toBeGreaterThanOrEqual(sorted[i - 1].end);
        }
      }
    }
  });

  it("flags bank redirection, anti-callback coercion, urgency, and suspicious URL on sample 1", () => {
    const bank = SAMPLE_MESSAGES[0];
    const output = runOfflineRulesAnalysis({
      sender: bank.sender,
      subject: bank.subject,
      body: bank.body,
    });

    const categories = new Set(output.indicators.map((i) => i.category));
    expect(categories.has("bank_detail_change")).toBe(true);
    expect(categories.has("threat_coercion")).toBe(true);
    expect(categories.has("urgency_pressure")).toBe(true);
    expect(categories.has("suspicious_url")).toBe(true);
    expect(output.defangedLinks).toHaveLength(1);
    expect(output.defangedLinks[0].defanged).toContain("hxxp://");
  });

  it("keeps routine HarborPOS receipt at low concern with zero high/medium highlights", () => {
    const receipt = SAMPLE_MESSAGES[2];
    const output = runOfflineRulesAnalysis({
      sender: receipt.sender,
      subject: receipt.subject,
      body: receipt.body,
    });

    expect(output.concern).toBe("low");
    expect(output.inlineHighlights).toHaveLength(0);
    expect(output.notVerifiable.some((n) => n.includes("SPF"))).toBe(true);
  });
});
