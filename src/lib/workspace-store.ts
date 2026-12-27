"use client";

import { useSyncExternalStore } from "react";
import {
  createLocalStorageRepository,
  type InvestigationRepository,
  type InvestigationUpdatePatch,
} from "@/lib/repository";
import { SEED_INVESTIGATIONS } from "@/lib/samples";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  type InvestigationRecord,
  type UrlCheckRecord,
  type WorkspacePreferences,
} from "@/lib/schemas";

export interface WorkspaceSnapshot {
  hydrated: boolean;
  investigations: InvestigationRecord[];
  urlChecks: UrlCheckRecord[];
  preferences: WorkspacePreferences;
}

/**
 * Seeds the 3 fictional demo cases once per browser storage.
 * After seeding is marked, clearing investigations keeps the workspace empty
 * until the user explicitly clicks "Restore Sample Demo Cases".
 */
export function ensureWorkspaceSeeded(repo: InvestigationRepository): boolean {
  if (repo.isSeeded()) return false;
  if (repo.listInvestigations().length === 0) {
    repo.replaceAllInvestigations(SEED_INVESTIGATIONS);
  }
  repo.savePreferences(repo.getPreferences());
  repo.markSeeded();
  return true;
}

export function restoreDemoInvestigations(
  repo: InvestigationRepository
): InvestigationRecord[] {
  repo.replaceAllInvestigations(SEED_INVESTIGATIONS);
  repo.markSeeded();
  return repo.listInvestigations();
}

const SERVER_SNAPSHOT: WorkspaceSnapshot = {
  hydrated: false,
  investigations: SEED_INVESTIGATIONS,
  urlChecks: [],
  preferences: DEFAULT_WORKSPACE_PREFERENCES,
};

let repoInstance: InvestigationRepository | null = null;
let cachedSnapshot: WorkspaceSnapshot | null = null;
const listeners = new Set<() => void>();

function getRepo(): InvestigationRepository {
  if (!repoInstance) {
    repoInstance = createLocalStorageRepository();
  }
  return repoInstance;
}

function readClientSnapshot(): WorkspaceSnapshot {
  const repo = getRepo();
  ensureWorkspaceSeeded(repo);
  return {
    hydrated: true,
    investigations: repo.listInvestigations(),
    urlChecks: repo.listUrlChecks(),
    preferences: repo.getPreferences(),
  };
}

function getClientSnapshot(): WorkspaceSnapshot {
  if (!cachedSnapshot) {
    cachedSnapshot = readClientSnapshot();
  }
  return cachedSnapshot;
}

function getServerSnapshot(): WorkspaceSnapshot {
  return SERVER_SNAPSHOT;
}

function emitChange(): void {
  cachedSnapshot = readClientSnapshot();
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  // Sync changes made in other browser tabs
  const handleStorage = (event: StorageEvent) => {
    if (event.key && event.key.startsWith("invoiceshield_")) {
      emitChange();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export const workspaceActions = {
  saveInvestigation(record: InvestigationRecord): InvestigationRecord {
    const saved = getRepo().saveInvestigation(record);
    emitChange();
    return saved;
  },

  updateInvestigation(
    id: string,
    patch: InvestigationUpdatePatch
  ): InvestigationRecord | undefined {
    const updated = getRepo().updateInvestigation(id, patch);
    emitChange();
    return updated;
  },

  deleteInvestigation(id: string): boolean {
    const deleted = getRepo().deleteInvestigation(id);
    if (deleted) emitChange();
    return deleted;
  },

  replaceAllInvestigations(records: InvestigationRecord[]): void {
    const repo = getRepo();
    repo.replaceAllInvestigations(records);
    repo.markSeeded();
    emitChange();
  },

  clearInvestigations(): void {
    const repo = getRepo();
    repo.clearInvestigations();
    repo.markSeeded();
    emitChange();
  },

  restoreSampleDemoCases(): InvestigationRecord[] {
    const restored = restoreDemoInvestigations(getRepo());
    emitChange();
    return restored;
  },

  saveUrlCheck(record: UrlCheckRecord): UrlCheckRecord {
    const saved = getRepo().saveUrlCheck(record);
    emitChange();
    return saved;
  },

  deleteUrlCheck(id: string): boolean {
    const deleted = getRepo().deleteUrlCheck(id);
    if (deleted) emitChange();
    return deleted;
  },

  clearUrlChecks(): void {
    getRepo().clearUrlChecks();
    emitChange();
  },

  savePreferences(preferences: WorkspacePreferences): WorkspacePreferences {
    const saved = getRepo().savePreferences(preferences);
    emitChange();
    return saved;
  },
};

export function useWorkspaceStore() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  return {
    ...snapshot,
    ...workspaceActions,
  };
}
