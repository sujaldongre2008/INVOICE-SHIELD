import { describe, expect, it } from "vitest";
import { createStoredZip } from "@/lib/zip";

describe("Pure TypeScript ZIP builder", () => {
  it("packages multiple entries with valid local and EOCD signatures", () => {
    const encoder = new TextEncoder();
    const archive = createStoredZip([
      { name: "hello.txt", data: encoder.encode("Hello InvoiceShield") },
      { name: "nested/file.json", data: encoder.encode('{"ok":true}') },
    ]);

    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    // Local file header signature: PK\x03\x04
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // EOCD signature at tail: PK\x05\x06
    expect(view.getUint32(archive.length - 22, true)).toBe(0x06054b50);
    // Entry count in EOCD
    expect(view.getUint16(archive.length - 12, true)).toBe(2);

    const decoded = new TextDecoder().decode(archive);
    expect(decoded).toContain("Hello InvoiceShield");
    expect(decoded).toContain("nested/file.json");
  });

  it("handles an empty archive cleanly", () => {
    const archive = createStoredZip([]);
    expect(archive.byteLength).toBe(22);
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    expect(view.getUint32(0, true)).toBe(0x06054b50);
  });
});
