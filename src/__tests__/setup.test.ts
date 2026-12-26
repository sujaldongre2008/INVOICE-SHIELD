import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("Phase 02 setup verification", () => {
  it("validates a minimal payload with Zod", () => {
    const schema = z.object({
      project: z.literal("InvoiceShield"),
      concern: z.enum(["low", "medium", "high"]),
    });

    const parsed = schema.parse({ project: "InvoiceShield", concern: "high" });
    expect(parsed).toEqual({ project: "InvoiceShield", concern: "high" });
  });

  it("rejects invalid enum values with Zod", () => {
    const concernSchema = z.enum(["low", "medium", "high"]);
    const result = concernSchema.safeParse("critical");
    expect(result.success).toBe(false);
  });
});
