import { DEFAULT_PREFERENCES, STORAGE_KEYS } from "../shared/storage";
import type { StoredPreferences } from "../shared/types";

export async function loadStoredPreferences(): Promise<StoredPreferences> {
  const raw = await chrome.storage.local.get([
    STORAGE_KEYS.defaults,
    STORAGE_KEYS.recentResult
  ]);

  const defaults =
    (raw[STORAGE_KEYS.defaults] as Partial<StoredPreferences> | undefined) ?? {};
  const recentResult =
    (raw[STORAGE_KEYS.recentResult] as StoredPreferences["recentResult"] | undefined) ??
    DEFAULT_PREFERENCES.recentResult;

  return {
    ...DEFAULT_PREFERENCES,
    ...defaults,
    recentResult
  };
}

export async function saveStoredPreferences(
  patch: Partial<StoredPreferences>
): Promise<StoredPreferences> {
  const current = await loadStoredPreferences();
  const next: StoredPreferences = {
    ...current,
    ...patch
  };

  await chrome.storage.local.set({
    [STORAGE_KEYS.defaults]: {
      defaultMode: next.defaultMode,
      defaultOrder: next.defaultOrder,
      defaultPrinter: next.defaultPrinter
    },
    [STORAGE_KEYS.recentResult]: next.recentResult
  });

  return next;
}
