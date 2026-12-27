import { describe, expect, it } from "vitest";
import {
  SAMPLE_MESSAGES,
  SAMPLE_URLS,
  SEED_INVESTIGATIONS,
  getSampleMessageById,
} from "@/lib/samples";
import { InvestigationRecordSchema } from "@/lib/schemas";

describe("Safe synthetic sample datasets", () => {
  it("contains 3 email samples covering high, medium, and low concern", () => {
    expect(SAMPLE_MESSAGES).toHaveLength(3);
    expect(SAMPLE_MESSAGES.map((m) => m.expectedConcern)).toEqual([
      "high",
      "medium",
      "low",
    ]);
    expect(getSampleMessageById("sample-bank-diversion")?.sender).toBe(
      "billing@northstar-supp1ies.xyz"
    );
  });

  it("contains 4 fictional defanged sample URLs", () => {
    expect(SAMPLE_URLS).toHaveLength(4);
    for (const sample of SAMPLE_URLS) {
      expect(sample.url.startsWith("hxxp")).toBe(true);
    }
  });

  it("passes Zod validation for every seeded investigation and keeps verbatim highlight offsets", () => {
    expect(SEED_INVESTIGATIONS).toHaveLength(3);
    for (const record of SEED_INVESTIGATIONS) {
      const parsed = InvestigationRecordSchema.safeParse(record);
      expect(parsed.success).toBe(true);

      for (const hl of record.result.inlineHighlights) {
        expect(record.body.slice(hl.start, hl.end)).toBe(hl.text);
      }

      for (const ev of record.result.evidenceQuotes) {
        expect(record.body.includes(ev.quote)).toBe(true);
      }
    }
  });
});
