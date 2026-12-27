import { describe, expect, it } from "vitest";
import { applyQuoteGate, findVerbatimSpan } from "@/lib/quote-gate";

const SAMPLE_BODY = [
  "Dear Accounts Payable,",
  "All wire transfers must be redirected\nimmediately to our new beneficiary account.",
  "Amount Due: $18,450.00",
  "Do not call our main office regarding this change.",
].join("\n");

describe("Verbatim Quote Gate", () => {
  it("keeps exact verbatim quotes and recovers offsets across wrapped lines", () => {
    const span = findVerbatimSpan(
      SAMPLE_BODY,
      '"All wire transfers must be redirected immediately to our new beneficiary account."'
    );
    expect(span).not.toBeNull();
    expect(SAMPLE_BODY.slice(span!.start, span!.end)).toBe(span!.exactText);
    expect(span!.exactText).toContain("redirected\nimmediately");
  });

  it("drops hallucinated, paraphrased, altered-amount, and too-short quotes", () => {
    const result = applyQuoteGate(SAMPLE_BODY, [
      {
        quote: "Do not call our main office regarding this change.",
        category: "threat_coercion",
        concern: "high",
        explanation: "Discourages independent callback verification.",
      },
      {
        // Altered amount ($19,450 instead of $18,450)
        quote: "Amount Due: $19,450.00",
        category: "general_observation",
        concern: "medium",
        explanation: "Hallucinated dollar amount.",
      },
      {
        // Paraphrased wording
        quote: "Please do not phone our office about the audit.",
        category: "threat_coercion",
        concern: "high",
        explanation: "Paraphrased sentence.",
      },
      {
        // Too short to be meaningful evidence
        quote: "wire",
        category: "bank_detail_change",
        concern: "low",
        explanation: "Too short.",
      },
    ]);

    expect(result.verifiedQuotes).toHaveLength(1);
    expect(result.verifiedQuotes[0].verified).toBe(true);
    expect(result.verifiedQuotes[0].source).toBe("ai");
    expect(result.droppedCount).toBe(3);
    expect(result.droppedQuotes).toEqual([
      "Amount Due: $19,450.00",
      "Please do not phone our office about the audit.",
      "wire",
    ]);
  });

  it("deduplicates quotes already captured by Layer 1 rules without counting them as dropped", () => {
    const result = applyQuoteGate(
      SAMPLE_BODY,
      [
        {
          quote: "Do not call our main office regarding this change.",
          category: "threat_coercion",
          concern: "high",
          explanation: "Duplicate of rule quote.",
        },
      ],
      {
        existingQuotes: [
          {
            id: "ev-rule-1",
            quote: "Do not call our main office regarding this change.",
            category: "threat_coercion",
            concern: "high",
            explanation: "Rule quote.",
            source: "rule",
            verified: true,
          },
        ],
      }
    );

    expect(result.verifiedQuotes).toHaveLength(0);
    expect(result.droppedCount).toBe(0);
  });
});
