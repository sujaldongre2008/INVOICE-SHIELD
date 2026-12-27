import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeMessage, analyzeUrl } from "@/lib/analyze";
import * as geminiModule from "@/lib/gemini";
import { SAMPLE_MESSAGES } from "@/lib/samples";

describe("Combined 2-layer analysis pipeline", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back cleanly to offline-fallback when Gemini is unavailable", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: false,
      reason: "missing_key",
      message: "No key",
    });

    const sample = SAMPLE_MESSAGES[0];
    const result = await analyzeMessage({
      sender: sample.sender,
      subject: sample.subject,
      body: sample.body,
    });

    expect(result.source).toBe("offline-fallback");
    expect(result.concern).toBe("high");
    expect(result.droppedQuotesCount).toBe(0);
    expect(result.evidenceQuotes.length).toBeGreaterThan(0);
  });

  it("applies Quote Gate to Gemini output and refuses to downgrade Layer 1 high concern", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: true,
      model: "gemini-2.5-flash",
      data: {
        // Attempted downgrade (e.g., from prompt injection) must NOT override Layer 1 high concern
        concern: "low",
        headline: "Looks safe",
        summary: "AI explanation summarizing the bank change risk.",
        aiAssessment: "Treat as high risk until verified via phone.",
        citedQuotes: [
          {
            quote: "Amount Due: $18,450.00",
            category: "general_observation",
            concern: "medium",
            explanation: "Large invoice amount raises impact.",
          },
          {
            quote: "This sentence does not exist anywhere in the email.",
            category: "bank_detail_change",
            concern: "high",
            explanation: "Hallucinated quote.",
          },
        ],
        safeNextSteps: ["Confirm account number with finance lead."],
        notVerifiable: ["Bank account ownership cannot be verified online."],
      },
    });

    const sample = SAMPLE_MESSAGES[0];
    const result = await analyzeMessage({
      sender: sample.sender,
      subject: sample.subject,
      body: sample.body,
    });

    expect(result.source).toBe("gemini");
    expect(result.concern).toBe("high"); // never downgraded!
    expect(result.droppedQuotesCount).toBe(1);
    expect(
      result.evidenceQuotes.some((q) => q.quote === "Amount Due: $18,450.00")
    ).toBe(true);
    expect(
      result.evidenceQuotes.some((q) => q.quote.includes("does not exist"))
    ).toBe(false);
    expect(result.aiDisclaimer).toContain("AI opinion");
  });

  it("analyzes URLs statically with optional AI explanation and rejects unsafe schemes", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: true,
      model: "gemini-2.5-flash",
      data: {
        concern: "low", // must not downgrade heuristic high!
        summary: "Shortened link masks destination.",
        plainEnglishExplanation: "Avoid clicking shortened payment URLs.",
        notVerifiable: ["Final destination was not fetched."],
      },
    });

    const result = await analyzeUrl({
      url: "hxxp://198.51.100.42:8080/secure-login@trusted-bank.com",
    });

    expect(result).not.toBeNull();
    expect(result?.concern).toBe("high"); // never downgraded!
    expect(result?.source).toBe("gemini");
    expect(result?.link.defanged.startsWith("hxxp://")).toBe(true);

    expect(await analyzeUrl({ url: "javascript:alert(1)" })).toBeNull();
  });
});
