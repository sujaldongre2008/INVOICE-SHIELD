import { z } from "zod";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  InvestigationRecordSchema,
  UrlCheckRecordSchema,
  WorkspacePreferencesSchema,
  type InvestigationRecord,
  type NextStep,
  type UrlCheckRecord,
  type WorkspacePreferences,
} from "@/lib/schemas";

export const STORAGE_KEYS = {
  investigations: "invoiceshield_investigations_v1",
  urlChecks: "invoiceshield_url_checks_v1",
  preferences: "invoiceshield_preferences_v1",
  seeded: "invoiceshield_seeded_v1",
} as const;

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface InvestigationUpdatePatch {
  title?: string;
  notes?: string;
  safeNextSteps?: NextStep[];
}

/**
 * Storage abstraction designed so InvoiceShield can swap localStorage
 * for PostgreSQL, Supabase, or Firestore without rewriting UI components.
 */
export interface InvestigationRepository {
  listInvestigations(): InvestigationRecord[];
  getInvestigation(id: string): InvestigationRecord | undefined;
  saveInvestigation(record: InvestigationRecord): InvestigationRecord;
  updateInvestigation(
    id: string,
    patch: InvestigationUpdatePatch
  ): InvestigationRecord | undefined;
  deleteInvestigation(id: string): boolean;
  replaceAllInvestigations(records: InvestigationRecord[]): void;
  clearInvestigations(): void;

  listUrlChecks(): UrlCheckRecord[];
  saveUrlCheck(record: UrlCheckRecord): UrlCheckRecord;
  deleteUrlCheck(id: string): boolean;
  clearUrlChecks(): void;

  getPreferences(): WorkspacePreferences;
  savePreferences(preferences: WorkspacePreferences): WorkspacePreferences;

  isSeeded(): boolean;
  markSeeded(): void;
}

export function createMemoryStorage(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function getBrowserLocalStorage(): StorageAdapter | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const InvestigationListSchema = z.array(InvestigationRecordSchema);
const UrlCheckListSchema = z.array(UrlCheckRecordSchema);

function readJsonArray<T>(
  storage: StorageAdapter,
  key: string,
  schema: z.ZodType<T[]>
): T[] {
  const raw = storage.getItem(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const validated = schema.safeParse(parsed);
    return validated.success ? validated.data : [];
  } catch {
    return [];
  }
}

function sortByCreatedDesc<T extends { createdAt?: string; checkedAt?: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const ta = new Date(a.createdAt ?? a.checkedAt ?? 0).getTime();
    const tb = new Date(b.createdAt ?? b.checkedAt ?? 0).getTime();
    return tb - ta;
  });
}

export function createLocalStorageRepository(
  customStorage?: StorageAdapter
): InvestigationRepository {
  const fallback = createMemoryStorage();
  const getStorage = (): StorageAdapter =>
    customStorage ?? getBrowserLocalStorage() ?? fallback;

  return {
    listInvestigations() {
      const items = readJsonArray(
        getStorage(),
        STORAGE_KEYS.investigations,
        InvestigationListSchema
      );
      return sortByCreatedDesc(items);
    },

    getInvestigation(id) {
      return this.listInvestigations().find((item) => item.id === id);
    },

    saveInvestigation(record) {
      const validated = InvestigationRecordSchema.parse(record);
      const existing = this.listInvestigations().filter(
        (item) => item.id !== validated.id
      );
      const next = sortByCreatedDesc([validated, ...existing]);
      getStorage().setItem(STORAGE_KEYS.investigations, JSON.stringify(next));
      return validated;
    },

    updateInvestigation(id, patch) {
      const items = this.listInvestigations();
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) return undefined;

      const current = items[idx];
      const updated: InvestigationRecord = InvestigationRecordSchema.parse({
        ...current,
        title: patch.title !== undefined ? patch.title.trim() || current.title : current.title,
        notes: patch.notes !== undefined ? patch.notes : current.notes,
        updatedAt: new Date().toISOString(),
        result:
          patch.safeNextSteps !== undefined
            ? { ...current.result, safeNextSteps: patch.safeNextSteps }
            : current.result,
      });

      items[idx] = updated;
      getStorage().setItem(
        STORAGE_KEYS.investigations,
        JSON.stringify(sortByCreatedDesc(items))
      );
      return updated;
    },

    deleteInvestigation(id) {
      const items = this.listInvestigations();
      const next = items.filter((item) => item.id !== id);
      if (next.length === items.length) return false;
      getStorage().setItem(STORAGE_KEYS.investigations, JSON.stringify(next));
      return true;
    },

    replaceAllInvestigations(records) {
      const validated = InvestigationListSchema.parse(records);
      getStorage().setItem(
        STORAGE_KEYS.investigations,
        JSON.stringify(sortByCreatedDesc(validated))
      );
    },

    clearInvestigations() {
      getStorage().setItem(STORAGE_KEYS.investigations, JSON.stringify([]));
    },

    listUrlChecks() {
      const items = readJsonArray(
        getStorage(),
        STORAGE_KEYS.urlChecks,
        UrlCheckListSchema
      );
      return sortByCreatedDesc(items);
    },

    saveUrlCheck(record) {
      const validated = UrlCheckRecordSchema.parse(record);
      const existing = this.listUrlChecks().filter(
        (item) => item.id !== validated.id
      );
      const next = sortByCreatedDesc([validated, ...existing]).slice(0, 50);
      getStorage().setItem(STORAGE_KEYS.urlChecks, JSON.stringify(next));
      return validated;
    },

    deleteUrlCheck(id) {
      const items = this.listUrlChecks();
      const next = items.filter((item) => item.id !== id);
      if (next.length === items.length) return false;
      getStorage().setItem(STORAGE_KEYS.urlChecks, JSON.stringify(next));
      return true;
    },

    clearUrlChecks() {
      getStorage().setItem(STORAGE_KEYS.urlChecks, JSON.stringify([]));
    },

    getPreferences() {
      const raw = getStorage().getItem(STORAGE_KEYS.preferences);
      if (!raw) return DEFAULT_WORKSPACE_PREFERENCES;
      try {
        const parsed: unknown = JSON.parse(raw);
        const validated = WorkspacePreferencesSchema.safeParse(parsed);
        return validated.success ? validated.data : DEFAULT_WORKSPACE_PREFERENCES;
      } catch {
        return DEFAULT_WORKSPACE_PREFERENCES;
      }
    },

    savePreferences(preferences) {
      const validated = WorkspacePreferencesSchema.parse(preferences);
      getStorage().setItem(STORAGE_KEYS.preferences, JSON.stringify(validated));
      return validated;
    },

    isSeeded() {
      return getStorage().getItem(STORAGE_KEYS.seeded) === "true";
    },

    markSeeded() {
      getStorage().setItem(STORAGE_KEYS.seeded, "true");
    },
  };
}
