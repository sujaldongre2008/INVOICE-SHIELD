import { describe, expect, it } from "vitest";
import {
  createLocalStorageRepository,
  createMemoryStorage,
} from "@/lib/repository";
import {
  ensureWorkspaceSeeded,
  restoreDemoInvestigations,
} from "@/lib/workspace-store";

describe("Workspace seeding helpers", () => {
  it("seeds the 3 demo investigations once and respects explicit clear afterward", () => {
    const repo = createLocalStorageRepository(createMemoryStorage());

    expect(ensureWorkspaceSeeded(repo)).toBe(true);
    expect(repo.isSeeded()).toBe(true);
    expect(repo.listInvestigations()).toHaveLength(3);

    // Subsequent runs do not re-seed
    expect(ensureWorkspaceSeeded(repo)).toBe(false);

    // Explicit clear stays empty across future checks
    repo.clearInvestigations();
    expect(repo.listInvestigations()).toHaveLength(0);
    expect(ensureWorkspaceSeeded(repo)).toBe(false);
    expect(repo.listInvestigations()).toHaveLength(0);
  });

  it("restores all 3 sample demo investigations on demand", () => {
    const repo = createLocalStorageRepository(createMemoryStorage());
    ensureWorkspaceSeeded(repo);
    repo.clearInvestigations();
    expect(repo.listInvestigations()).toHaveLength(0);

    const restored = restoreDemoInvestigations(repo);
    expect(restored).toHaveLength(3);
    expect(restored.map((r) => r.id)).toContain("demo-inv-101");
  });
});
