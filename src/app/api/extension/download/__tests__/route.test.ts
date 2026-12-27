import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/extension/download/route";

describe("GET /api/extension/download", () => {
  it("returns a valid ZIP archive containing the Manifest V3 prototype files", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toContain(
      "invoiceshield-extension.zip"
    );

    const bytes = new Uint8Array(await res.arrayBuffer());
    // ZIP local file header signature: PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    const textView = new TextDecoder().decode(bytes);
    expect(textView).toContain("invoiceshield-extension/manifest.json");
    expect(textView).toContain("invoiceshield-extension/rules.js");
    expect(textView).toContain("invoiceshield-extension/content.js");
    expect(textView).toContain("invoiceshield-extension/popup.html");
  });
});
