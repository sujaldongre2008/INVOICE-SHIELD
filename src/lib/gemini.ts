const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite-preview";
const DEFAULT_TIMEOUT_MS = 18_000;
const RETRY_DELAY_MS = 500;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export type GeminiFailureReason =
  | "missing_key"
  | "timeout"
  | "http_error"
  | "network_error"
  | "empty_response"
  | "invalid_json";

export type GeminiJsonResult =
  | { ok: true; data: unknown; model: string }
  | {
      ok: false;
      reason: GeminiFailureReason;
      message: string;
      status?: number;
    };

export interface GeminiJsonRequest {
  systemPrompt: string;
  userPrompt: string;
  timeoutMs?: number;
  temperature?: number;
  model?: string;
}

function assertServerSide(): void {
  if (typeof window !== "undefined") {
    throw new Error("src/lib/gemini.ts must only be called on the server.");
  }
}

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export function isGeminiConfigured(): boolean {
  assertServerSide();
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function stripJsonCodeFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1]?.trim() ?? trimmed;
}

function extractCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0] as {
    content?: { parts?: Array<{ text?: unknown }> };
  };
  const parts = first?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const textPart = parts.find((p) => typeof p?.text === "string");
  return typeof textPart?.text === "string" ? textPart.text : null;
}

/**
 * Calls Gemini's stateless `generateContent` REST endpoint in JSON mode.
 *
 * Security boundaries:
 * - Server-only (throws if called in a browser context).
 * - Sends the API key via the `x-goog-api-key` header (never in the URL).
 * - Never includes the API key in returned error messages.
 * - Uses an AbortController timeout and returns structured failure objects
 *   so callers can fall back seamlessly to offline Layer 1 rules.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableFailure(result: GeminiJsonResult): boolean {
  if (result.ok) return false;
  if (result.reason === "timeout" || result.reason === "network_error") {
    return true;
  }
  return (
    result.reason === "http_error" &&
    (result.status === 429 || (result.status !== undefined && result.status >= 500))
  );
}

async function callSingleModel(
  apiKey: string,
  model: string,
  request: GeminiJsonRequest,
  timeoutMs: number
): Promise<GeminiJsonResult> {
  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: request.systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: request.userPrompt }],
          },
        ],
        generationConfig: {
          temperature: request.temperature ?? 0.2,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: "http_error",
        status: response.status,
        message: `Gemini API returned HTTP ${response.status}. Falling back to offline rules.`,
      };
    }

    const payload: unknown = await response.json();
    const rawText = extractCandidateText(payload);
    if (!rawText) {
      return {
        ok: false,
        reason: "empty_response",
        message: "Gemini returned an empty response. Falling back to offline rules.",
      };
    }

    try {
      const parsed: unknown = JSON.parse(stripJsonCodeFences(rawText));
      return { ok: true, data: parsed, model };
    } catch {
      return {
        ok: false,
        reason: "invalid_json",
        message: "Gemini returned non-JSON output. Falling back to offline rules.",
      };
    }
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: `Gemini API timed out after ${timeoutMs}ms. Falling back to offline rules.`,
      };
    }
    return {
      ok: false,
      reason: "network_error",
      message: "Unable to reach Gemini API. Falling back to offline rules.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function callGeminiJson(
  request: GeminiJsonRequest
): Promise<GeminiJsonResult> {
  assertServerSide();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      reason: "missing_key",
      message: "GEMINI_API_KEY is not configured; using offline rule analysis.",
    };
  }

  const primaryModel = request.model?.trim() || getConfiguredGeminiModel();
  const timeoutMs = request.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const firstAttempt = await callSingleModel(apiKey, primaryModel, request, timeoutMs);
  if (firstAttempt.ok || !isRetryableFailure(firstAttempt)) {
    return firstAttempt;
  }

  // Brief retry using fallback model for transient 429 / 5xx / network blips
  await sleep(RETRY_DELAY_MS);
  const retryModel =
    !request.model && primaryModel !== FALLBACK_GEMINI_MODEL
      ? FALLBACK_GEMINI_MODEL
      : primaryModel;
  return callSingleModel(apiKey, retryModel, request, timeoutMs);
}
