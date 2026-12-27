import { NextResponse } from "next/server";
import { analyzeMessage } from "@/lib/analyze";
import { AnalyzeMessageRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 60_000;

export async function POST(request: Request): Promise<NextResponse> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error: "Request payload is too large. Please submit a shorter message.",
        },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (rawText.length > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: "Request payload is too large. Please submit a shorter message.",
      },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = AnalyzeMessageRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Invalid analysis request.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const result = await analyzeMessage({
      sender: parsed.data.sender,
      subject: parsed.data.subject,
      body: parsed.data.body,
      rawHeaders: parsed.data.rawHeaders,
      includeAi: parsed.data.includeAi,
    });

    return NextResponse.json(
      { ok: true, result },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to complete analysis right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
