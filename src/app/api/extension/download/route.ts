import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createStoredZip } from "@/lib/zip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EXTENSION_FILES = [
  "manifest.json",
  "rules.js",
  "content.js",
  "popup.html",
  "popup.js",
  "README.md",
];

export async function GET(): Promise<NextResponse> {
  try {
    const extDir = path.join(process.cwd(), "invoiceshield-extension");
    const entries = await Promise.all(
      EXTENSION_FILES.map(async (filename) => {
        const buf = await readFile(path.join(extDir, filename));
        return {
          name: `invoiceshield-extension/${filename}`,
          data: new Uint8Array(buf),
        };
      })
    );

    const zipBytes = createStoredZip(entries);
    return new NextResponse(Buffer.from(zipBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="invoiceshield-extension.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Extension package is unavailable." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
