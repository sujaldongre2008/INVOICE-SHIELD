import { describe, expect, it } from "vitest";
import {
  STORAGE_KEYS,
  createLocalStorageRepository,
  createMemoryStorage,
} from "@/lib/repository";
import { SEED_INVESTIGATIONS } from "@/lib/samples";
import { DEFAULT_WORKSPACE_PREFERENCES } from "@/lib/schemas";

describe("InvestigationRepository localStorage adapter", () => {
  it("supports full investigation CRUD and notes editing", () => {
    const repo = createLocalStorageRepository(createMemoryStorage());
    expect(repo.listInvestigations()).toHaveLength(0);

    repo.saveInvestigation(SEED_INVESTIGATIONS[1]);
    repo.saveInvestigation(SEED_INVESTIGATIONS[0]);

    // Sorted newest first
    const list = repo.listInvestigations();
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe("demo-inv-101");

    // Update title & notes
    const updated = repo.updateInvestigation("demo-inv-101", {
      title: "Updated Case Title",
      notes: "Called supplier — confirmed scam.",
    });
    expect(updated?.title).toBe("Updated Case Title");
    expect(updated?.notes).toBe("Called supplier — confirmed scam.");
    expect(repo.getInvestigation("demo-inv-101")?.notes).toBe(
      "Called supplier — confirmed scam."
    );

    // Delete
    expect(repo.deleteInvestigation("demo-inv-101")).toBe(true);
    expect(repo.deleteInvestigation("non-existent")).toBe(false);
    expect(repo.listInvestigations()).toHaveLength(1);

    repo.clearInvestigations();
    expect(repo.listInvestigations()).toHaveLength(0);
  });

  it("persists URL checks, preferences, and gracefully handles corrupted storage", () => {
    const memory = createMemoryStorage();
    const repo = createLocalStorageRepository(memory);

    expect(repo.getPreferences()).toEqual(DEFAULT_WORKSPACE_PREFERENCES);
    repo.savePreferences({
      ...DEFAULT_WORKSPACE_PREFERENCES,
      organizationName: "Corner Bakery LLC",
      maskSenderInPdf: true,
    });
    expect(repo.getPreferences().organizationName).toBe("Corner Bakery LLC");
    expect(repo.getPreferences().maskSenderInPdf).toBe(true);

    repo.saveUrlCheck({
      id: "url-1",
      inputUrl: "hxxps://bit.ly/3xInvHold904",
      link: {
        original: "https://bit.ly/3xInvHold904",
        defanged: "hxxps://bit[.]ly/3xInvHold904",
        hostname: "bit.ly",
        protocol: "https:",
        isHttps: true,
        isIpHost: false,
        isShortener: true,
        hasAtSymbol: false,
        suspiciousTld: false,
        concern: "medium",
        reasons: ["URL shortener hides destination"],
      },
      concern: "medium",
      summary: "Caution — shortened URL.",
      notVerifiable: ["Destination page was never opened."],
      source: "offline-fallback",
      checkedAt: "2026-04-18T10:00:00.000Z",
    });
    expect(repo.listUrlChecks()).toHaveLength(1);
    expect(repo.deleteUrlCheck("url-1")).toBe(true);
    expect(repo.listUrlChecks()).toHaveLength(0);

    // Corrupt storage falls back safely without throwing
    memory.setItem(STORAGE_KEYS.investigations, "{not-valid-json");
    memory.setItem(STORAGE_KEYS.preferences, "{broken");
    expect(repo.listInvestigations()).toEqual([]);
    expect(repo.getPreferences()).toEqual(DEFAULT_WORKSPACE_PREFERENCES);
  });
});
