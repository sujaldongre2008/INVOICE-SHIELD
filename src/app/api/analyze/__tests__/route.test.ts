import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import * as geminiModule from "@/lib/gemini";
import { SAMPLE_MESSAGES } from "@/lib/samples";
import { MAX_MESSAGE_LENGTH } from "@/lib/schemas";

function buildJsonRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/analyze", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 400 for malformed JSON", async () => {
    const req = new Request("http://localhost:3000/api/analyze", {
      method: "POST",
      body: "{bad json",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain("Invalid JSON");
  });

  it("returns 400 for empty or oversized message body", async () => {
    const emptyRes = await POST(buildJsonRequest({ body: "   " }));
    expect(emptyRes.status).toBe(400);

    const longRes = await POST(
      buildJsonRequest({ body: "x".repeat(MAX_MESSAGE_LENGTH + 1) })
    );
    expect(longRes.status).toBe(400);
  });

  it("returns 200 with offline-fallback when Gemini key is absent", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: false,
      reason: "missing_key",
      message: "missing key",
    });

    const sample = SAMPLE_MESSAGES[0];
    const res = await POST(
      buildJsonRequest({
        sender: sample.sender,
        subject: sample.subject,
        body: sample.body,
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const json = (await res.json()) as {
      ok: boolean;
      result: { source: string; concern: string; evidenceQuotes: unknown[] };
    };
    expect(json.ok).toBe(true);
    expect(json.result.source).toBe("offline-fallback");
    expect(json.result.concern).toBe("high");
    expect(json.result.evidenceQuotes.length).toBeGreaterThan(0);
  });

  it("returns 200 with source 'gemini' when mocked Gemini returns valid output", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: true,
      model: "gemini-2.5-flash",
      data: {
        concern: "high",
        headline: "Hold payment and call vendor",
        summary: "Clear invoice redirection signals.",
        aiAssessment: "Verify bank changes by phone before wiring.",
        citedQuotes: [],
        safeNextSteps: ["Call vendor via known phone number."],
        notVerifiable: ["No .eml headers uploaded."],
      },
    });

    const sample = SAMPLE_MESSAGES[0];
    const res = await POST(
      buildJsonRequest({
        sender: sample.sender,
        subject: sample.subject,
        body: sample.body,
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      result: { source: string; aiDisclaimer: string };
    };
    expect(json.ok).toBe(true);
    expect(json.result.source).toBe("gemini");
    expect(json.result.aiDisclaimer).toContain("AI opinion");
  });
});
