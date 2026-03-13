import {
  DEFAULT_PRINT_MODE,
  DEFAULT_PRINT_ORDER,
  type StoredPreferences
} from "./types";

export const STORAGE_KEYS = {
  defaults: "print.defaults",
  recentResult: "print.recentResult"
} as const;

export const DEFAULT_PREFERENCES: StoredPreferences = {
  defaultPrinter: "",
  defaultMode: DEFAULT_PRINT_MODE,
  defaultOrder: DEFAULT_PRINT_ORDER,
  recentResult: null
};
