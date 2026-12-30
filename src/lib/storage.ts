import {
  DEFAULT_PROFILE,
  SCHEMA_VERSION,
  createStarterWorkoutPlans,
} from '../data/defaults';
import { createInitialCoachState } from '../data/coachPlan';
import {
  HerfitExportPayload,
  HerfitStoreData,
  StorageDiagnostics,
} from '../types/herfit';

const STORAGE_PREFIX = 'herfit_v1_';
const FULL_DATA_KEY = `${STORAGE_PREFIX}store`;

let lastStorageError: string | null = null;

function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__herfit_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (err) {
    lastStorageError =
      err instanceof Error ? err.message : 'LocalStorage is unavailable in this browser.';
    return false;
  }
}

export function getItem<T>(key: string, fallback: T): T {
  const fullKey = key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
  try {
    if (typeof window === 'undefined' || !isLocalStorageAvailable()) {
      return fallback;
    }
    const raw = window.localStorage.getItem(fullKey);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw) as T;
    lastStorageError = null;
    return parsed;
  } catch (err) {
    lastStorageError =
      err instanceof Error
        ? `Recovered from unreadable data for "${key}": ${err.message}`
        : `Recovered from unreadable data for "${key}".`;
    return fallback;
  }
}

export function setItem<T>(key: string, value: T): { ok: boolean; error?: string } {
  const fullKey = key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
  try {
    if (typeof window === 'undefined' || !isLocalStorageAvailable()) {
      const error = 'Browser storage is unavailable. Changes may not persist after closing.';
      lastStorageError = error;
      return { ok: false, error };
    }
    window.localStorage.setItem(fullKey, JSON.stringify(value));
    lastStorageError = null;
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    const error = isQuota
      ? 'Browser storage is full. Please export a backup and free up space.'
      : err instanceof Error
        ? err.message
        : 'Unable to save to browser storage.';
    lastStorageError = error;
    return { ok: false, error };
  }
}

export function updateItem<T>(
  key: string,
  fallback: T,
  updater: (current: T) => T
): { ok: boolean; value: T; error?: string } {
  const current = getItem<T>(key, fallback);
  const next = updater(current);
  const result = setItem<T>(key, next);
  return { ...result, value: next };
}

export function removeItem(key: string): { ok: boolean; error?: string } {
  const fullKey = key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
  try {
    if (typeof window === 'undefined' || !isLocalStorageAvailable()) {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    window.localStorage.removeItem(fullKey);
    return { ok: true };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unable to remove storage item.';
    lastStorageError = error;
    return { ok: false, error };
  }
}

export function createInitialStore(): HerfitStoreData {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: { ...DEFAULT_PROFILE },
    workoutPlans: createStarterWorkoutPlans(),
    completedWorkouts: [],
    customExercises: [],
    foodEntries: [],
    weightEntries: [],
    waterEntries: [],
    journalEntries: [],
    coachState: createInitialCoachState(),
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validateAndNormalizeStore(raw: unknown): {
  valid: boolean;
  data?: HerfitStoreData;
  error?: string;
} {
  if (!isObject(raw)) {
    return { valid: false, error: 'Backup file does not contain a valid JSON object.' };
  }

  // Accept either wrapped export payload or raw store object
  const candidate =
    raw.app === 'HERFIT' && isObject(raw.data) ? raw.data : raw;

  if (!isObject(candidate)) {
    return { valid: false, error: 'Backup structure is missing HERFIT data.' };
  }

  const requiredArrays = [
    'workoutPlans',
    'completedWorkouts',
    'foodEntries',
    'weightEntries',
    'waterEntries',
    'journalEntries',
  ];

  for (const field of requiredArrays) {
    if (!Array.isArray(candidate[field])) {
      return {
        valid: false,
        error: `Invalid backup: "${field}" list is missing or malformed.`,
      };
    }
  }

  const rawProfile = isObject(candidate.profile) ? candidate.profile : {};

  const normalized: HerfitStoreData = {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      displayName:
        typeof rawProfile.displayName === 'string' && rawProfile.displayName.trim()
          ? rawProfile.displayName.trim()
          : DEFAULT_PROFILE.displayName,
      dailyCalorieGoal:
        typeof rawProfile.dailyCalorieGoal === 'number' && rawProfile.dailyCalorieGoal > 0
          ? rawProfile.dailyCalorieGoal
          : DEFAULT_PROFILE.dailyCalorieGoal,
      dailyProteinGoal:
        typeof rawProfile.dailyProteinGoal === 'number' && rawProfile.dailyProteinGoal >= 0
          ? rawProfile.dailyProteinGoal
          : DEFAULT_PROFILE.dailyProteinGoal,
      dailyCarbsGoal:
        typeof rawProfile.dailyCarbsGoal === 'number' && rawProfile.dailyCarbsGoal >= 0
          ? rawProfile.dailyCarbsGoal
          : DEFAULT_PROFILE.dailyCarbsGoal,
      dailyFatGoal:
        typeof rawProfile.dailyFatGoal === 'number' && rawProfile.dailyFatGoal >= 0
          ? rawProfile.dailyFatGoal
          : DEFAULT_PROFILE.dailyFatGoal,
      dailyWaterGoalMl:
        typeof rawProfile.dailyWaterGoalMl === 'number' && rawProfile.dailyWaterGoalMl > 0
          ? rawProfile.dailyWaterGoalMl
          : DEFAULT_PROFILE.dailyWaterGoalMl,
      weeklyWorkoutGoal:
        typeof rawProfile.weeklyWorkoutGoal === 'number' && rawProfile.weeklyWorkoutGoal > 0
          ? Math.min(14, Math.max(1, Math.round(rawProfile.weeklyWorkoutGoal)))
          : DEFAULT_PROFILE.weeklyWorkoutGoal,
      targetWeightKg:
        typeof rawProfile.targetWeightKg === 'number' && rawProfile.targetWeightKg > 0
          ? rawProfile.targetWeightKg
          : null,
    },
    workoutPlans: candidate.workoutPlans as HerfitStoreData['workoutPlans'],
    completedWorkouts: candidate.completedWorkouts as HerfitStoreData['completedWorkouts'],
    customExercises: Array.isArray(candidate.customExercises)
      ? (candidate.customExercises as HerfitStoreData['customExercises'])
      : [],
    foodEntries: candidate.foodEntries as HerfitStoreData['foodEntries'],
    weightEntries: candidate.weightEntries as HerfitStoreData['weightEntries'],
    waterEntries: candidate.waterEntries as HerfitStoreData['waterEntries'],
    journalEntries: candidate.journalEntries as HerfitStoreData['journalEntries'],
    coachState: isObject(candidate.coachState)
      ? {
          ...createInitialCoachState(),
          ...(candidate.coachState as Partial<HerfitStoreData['coachState']>),
          config: {
            ...createInitialCoachState().config,
            ...(isObject((candidate.coachState as Record<string, unknown>).config)
              ? ((candidate.coachState as Record<string, unknown>).config as Partial<
                  NonNullable<HerfitStoreData['coachState']>['config']
                >)
              : {}),
          },
        }
      : createInitialCoachState(),
  };

  return { valid: true, data: normalized };
}

export function loadFullStore(): HerfitStoreData {
  const existing = getItem<unknown>(FULL_DATA_KEY, null);
  if (!existing) {
    const initial = createInitialStore();
    setItem(FULL_DATA_KEY, initial);
    return initial;
  }
  const checked = validateAndNormalizeStore(existing);
  if (checked.valid && checked.data) {
    return checked.data;
  }
  // If data was corrupted, do not silently wipe without keeping a recovery copy.
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}corrupted_backup`, JSON.stringify(existing));
  } catch {
    // ignore
  }
  const initial = createInitialStore();
  setItem(FULL_DATA_KEY, initial);
  return initial;
}

export function saveFullStore(data: HerfitStoreData): { ok: boolean; error?: string } {
  return setItem(FULL_DATA_KEY, data);
}

export function exportData(): string {
  const current = loadFullStore();
  const payload: HerfitExportPayload = {
    app: 'HERFIT',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: current,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportPayload(jsonText: string): {
  valid: boolean;
  data?: HerfitStoreData;
  exportedAt?: string;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as unknown;
    const result = validateAndNormalizeStore(parsed);
    if (!result.valid || !result.data) {
      return { valid: false, error: result.error };
    }
    const exportedAt =
      isObject(parsed) && typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : undefined;
    return { valid: true, data: result.data, exportedAt };
  } catch {
    return {
      valid: false,
      error: 'The selected file is not valid JSON. Please choose a HERFIT backup file.',
    };
  }
}

export function importData(data: HerfitStoreData): { ok: boolean; error?: string } {
  return saveFullStore(data);
}

export function clearAllData(keepStarterPlans = true): {
  ok: boolean;
  freshStore: HerfitStoreData;
  error?: string;
} {
  const freshStore: HerfitStoreData = {
    schemaVersion: SCHEMA_VERSION,
    profile: { ...DEFAULT_PROFILE },
    workoutPlans: keepStarterPlans ? createStarterWorkoutPlans() : [],
    completedWorkouts: [],
    customExercises: [],
    foodEntries: [],
    weightEntries: [],
    waterEntries: [],
    journalEntries: [],
  };
  const removed = removeItem(FULL_DATA_KEY);
  const saved = saveFullStore(freshStore);
  return {
    ok: removed.ok && saved.ok,
    freshStore,
    error: saved.error || removed.error,
  };
}

export function getStorageDiagnostics(): StorageDiagnostics {
  const available = typeof window !== 'undefined' && isLocalStorageAvailable();
  let bytesUsed = 0;
  if (available) {
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          const val = window.localStorage.getItem(k) || '';
          bytesUsed += (k.length + val.length) * 2;
        }
      }
    } catch {
      // ignore
    }
  }
  return {
    available,
    bytesUsed,
    lastError: lastStorageError,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
