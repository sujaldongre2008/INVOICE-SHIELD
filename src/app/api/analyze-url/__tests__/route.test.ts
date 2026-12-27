import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze-url/route";
import * as geminiModule from "@/lib/gemini";

function buildJsonRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/analyze-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/analyze-url", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects empty, malformed, and unsafe non-HTTP(S) schemes", async () => {
    expect(
      (
        await POST(
          new Request("http://localhost:3000/api/analyze-url", {
            method: "POST",
            body: "{oops",
          })
        )
      ).status
    ).toBe(400);

    expect((await POST(buildJsonRequest({ url: "   " }))).status).toBe(400);
    expect(
      (await POST(buildJsonRequest({ url: "javascript:alert(1)" }))).status
    ).toBe(400);
  });

  it("inspects a defanged URL offline without making outbound requests", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: false,
      reason: "missing_key",
      message: "no key",
    });

    const res = await POST(
      buildJsonRequest({
        url: "hxxp://198.51.100.42:8080/secure-login@trusted-bank.com",
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(fetchSpy).not.toHaveBeenCalled();

    const json = (await res.json()) as {
      ok: boolean;
      result: { concern: string; source: string; link: { defanged: string } };
    };
    expect(json.ok).toBe(true);
    expect(json.result.concern).toBe("high");
    expect(json.result.source).toBe("offline-fallback");
    expect(json.result.link.defanged.startsWith("hxxp://")).toBe(true);
  });

  it("returns AI explanation when mocked Gemini succeeds", async () => {
    vi.spyOn(geminiModule, "callGeminiJson").mockResolvedValue({
      ok: true,
      model: "gemini-2.5-flash",
      data: {
        concern: "medium",
        summary: "Shortened courier payment link hides the destination.",
        plainEnglishExplanation:
          "Avoid paying fees through shortened links because you cannot verify the real server first.",
        notVerifiable: ["Destination page was never opened."],
      },
    });

    const res = await POST(
      buildJsonRequest({ url: "hxxps://bit.ly/3xInvHold904", includeAi: true })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      result: { source: string; concern: string; aiExplanation?: string };
    };
    expect(json.ok).toBe(true);
    expect(json.result.source).toBe("gemini");
    expect(json.result.concern).toBe("medium");
    expect(json.result.aiExplanation).toContain("shortened links");
  });
});
