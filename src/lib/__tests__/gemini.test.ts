import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callGeminiJson, isGeminiConfigured } from "@/lib/gemini";

describe("Server-only Gemini API client", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
    vi.restoreAllMocks();
  });

  it("falls back cleanly with missing_key when GEMINI_API_KEY is unset", async () => {
    expect(isGeminiConfigured()).toBe(false);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const result = await callGeminiJson({
      systemPrompt: "sys",
      userPrompt: "usr",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("missing_key");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends key via header (never URL) and parses JSON response", async () => {
    process.env.GEMINI_API_KEY = "test-placeholder-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: '{"summary":"Risky bank change","concern":"high"}' }],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const result = await callGeminiJson({
      systemPrompt: "Analyze strictly.",
      userPrompt: "Invoice notice.",
    });

    expect(result).toEqual({
      ok: true,
      model: "gemini-2.5-flash",
      data: { summary: "Risky bank change", concern: "high" },
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).not.toContain("test-placeholder-key");
    const headers = init?.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("test-placeholder-key");
  });

  it("handles HTTP errors without leaking the API key", async () => {
    process.env.GEMINI_API_KEY = "super-secret-value";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("quota exceeded", { status: 429 })
    );

    const result = await callGeminiJson({
      systemPrompt: "sys",
      userPrompt: "usr",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("http_error");
      expect(result.status).toBe(429);
      expect(result.message).not.toContain("super-secret-value");
    }
  });

  it("handles invalid JSON and AbortError timeouts gracefully", async () => {
    process.env.GEMINI_API_KEY = "test-placeholder-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "not json at all" }] } }],
        }),
        { status: 200 }
      )
    );

    const invalid = await callGeminiJson({ systemPrompt: "sys", userPrompt: "usr" });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.reason).toBe("invalid_json");

    const abortErr = new Error("aborted");
    abortErr.name = "AbortError";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(abortErr);

    const timedOut = await callGeminiJson({
      systemPrompt: "sys",
      userPrompt: "usr",
      timeoutMs: 50,
    });
    expect(timedOut.ok).toBe(false);
    if (!timedOut.ok) expect(timedOut.reason).toBe("timeout");
  });
});
