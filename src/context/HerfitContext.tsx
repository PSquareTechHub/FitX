import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CoachConfig,
  CoachState,
  CompletedWorkout,
  ExerciseDefinition,
  FoodEntry,
  HerfitStoreData,
  JournalEntry,
  NavRoute,
  UserProfileGoals,
  WaterEntry,
  WeightEntry,
  WorkoutPlan,
} from '../types/herfit';
import { BUILTIN_EXERCISES } from '../data/defaults';
import {
  coachDayToWorkoutPlan,
  createInitialCoachState,
  generateCoachWeekPlan,
} from '../data/coachPlan';
import { createId, toLocalDateKey } from '../lib/dates';
import {
  clearAllData as storageClearAllData,
  exportData as storageExportData,
  getStorageDiagnostics,
  importData as storageImportData,
  loadFullStore,
  saveFullStore,
} from '../lib/storage';
import { clearMediaAssets, deleteMediaAsset } from '../lib/indexedDb';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface HerfitContextValue {
  store: HerfitStoreData;
  allExercises: ExerciseDefinition[];
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Profile / Goals
  updateProfile: (patch: Partial<UserProfileGoals>) => void;

  // Workouts
  saveWorkoutPlan: (plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => WorkoutPlan;
  deleteWorkoutPlan: (planId: string) => void;
  logCompletedWorkout: (entry: Omit<CompletedWorkout, 'id' | 'completedAt'>) => void;
  deleteCompletedWorkout: (id: string) => void;
  addCustomExercise: (exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>) => ExerciseDefinition;
  deleteCustomExercise: (id: string) => void;

  // Food
  addFoodEntry: (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => void;
  updateFoodEntry: (id: string, patch: Partial<Omit<FoodEntry, 'id' | 'createdAt'>>) => void;
  deleteFoodEntry: (id: string) => void;

  // Weight
  addWeightEntry: (weightKg: number, date: string, note?: string) => void;
  deleteWeightEntry: (id: string) => void;

  // Water
  addWaterEntry: (amountMl: number, date?: string) => void;
  deleteWaterEntry: (id: string) => void;

  // Journal
  saveJournalEntry: (
    entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => JournalEntry;
  deleteJournalEntry: (id: string) => void;

  // AI Coach 45-Min Weekly Plan
  coachState: CoachState;
  updateCoachConfig: (patch: Partial<CoachConfig>) => void;
  toggleCoachExercise: (week: number, dayName: string, exerciseId: string) => void;
  toggleCoachDayComplete: (week: number, dayName: string, focus: string, exerciseCount: number, totalSets: number) => void;
  toggleRestDayLogged: (date?: string) => void;
  syncCoachWeekToPlans: () => void;

  // Backup / Reset
  exportBackupJson: () => string;
  replaceStoreWithImport: (data: HerfitStoreData) => boolean;
  resetAllAppData: (keepStarterPlans?: boolean) => void;
  refreshDiagnostics: () => ReturnType<typeof getStorageDiagnostics>;
}

const HerfitContext = createContext<HerfitContextValue | null>(null);

export const HerfitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<HerfitStoreData>(() => loadFullStore());
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey());
  const [storageWarning, setStorageWarning] = useState<string | null>(() => {
    const diag = getStorageDiagnostics();
    return diag.lastError || (!diag.available ? 'Browser storage is unavailable.' : null);
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: createId('toast'), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const commitStore = useCallback(
    (updater: (prev: HerfitStoreData) => HerfitStoreData) => {
      setStore((prev) => {
        const next = updater(prev);
        const result = saveFullStore(next);
        if (!result.ok && result.error) {
          setStorageWarning(result.error);
          showToast(result.error, 'error');
        }
        return next;
      });
    },
    [showToast]
  );

  // Sync across browser tabs if open simultaneously
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'herfit_v1_store') {
        setStore(loadFullStore());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const allExercises = useMemo(
    () => [...BUILTIN_EXERCISES, ...store.customExercises],
    [store.customExercises]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfileGoals>) => {
      commitStore((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      showToast('Goals saved locally');
    },
    [commitStore, showToast]
  );

  const saveWorkoutPlan = useCallback(
    (plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): WorkoutPlan => {
      const now = new Date().toISOString();
      const saved: WorkoutPlan = {
        ...plan,
        id: plan.id || createId('plan'),
        createdAt:
          (plan.id && store.workoutPlans.find((p) => p.id === plan.id)?.createdAt) || now,
        updatedAt: now,
      };
      commitStore((prev) => {
        const exists = prev.workoutPlans.some((p) => p.id === saved.id);
        return {
          ...prev,
          workoutPlans: exists
            ? prev.workoutPlans.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev.workoutPlans],
        };
      });
      showToast(plan.id ? 'Workout plan updated' : 'Workout plan created');
      return saved;
    },
    [commitStore, showToast, store.workoutPlans]
  );

  const deleteWorkoutPlan = useCallback(
    (planId: string) => {
      commitStore((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.filter((p) => p.id !== planId),
      }));
      showToast('Workout plan deleted', 'info');
    },
    [commitStore, showToast]
  );

  const logCompletedWorkout = useCallback(
    (entry: Omit<CompletedWorkout, 'id' | 'completedAt'>) => {
      const record: CompletedWorkout = {
        ...entry,
        id: createId('cw'),
        completedAt: new Date().toISOString(),
      };
      commitStore((prev) => ({
        ...prev,
        completedWorkouts: [record, ...prev.completedWorkouts],
      }));
      showToast(`Workout completed: ${entry.planName}`);
    },
    [commitStore, showToast]
  );

  const deleteCompletedWorkout = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        completedWorkouts: prev.completedWorkouts.filter((w) => w.id !== id),
      }));
      showToast('Workout entry removed', 'info');
    },
    [commitStore, showToast]
  );

  const addCustomExercise = useCallback(
    (exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>): ExerciseDefinition => {
      const record: ExerciseDefinition = {
        ...exercise,
        id: createId('cex'),
        isCustom: true,
      };
      commitStore((prev) => ({
        ...prev,
        customExercises: [record, ...prev.customExercises],
      }));
      showToast('Exercise saved to your library');
      return record;
    },
    [commitStore, showToast]
  );

  const deleteCustomExercise = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        customExercises: prev.customExercises.filter((e) => e.id !== id),
      }));
      showToast('Custom exercise removed', 'info');
    },
    [commitStore, showToast]
  );

  const addFoodEntry = useCallback(
    (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => {
      const record: FoodEntry = {
        ...entry,
        id: createId('food'),
        createdAt: new Date().toISOString(),
      };
      commitStore((prev) => ({
        ...prev,
        foodEntries: [record, ...prev.foodEntries],
      }));
      showToast(`Added ${entry.name}`);
    },
    [commitStore, showToast]
  );

  const updateFoodEntry = useCallback(
    (id: string, patch: Partial<Omit<FoodEntry, 'id' | 'createdAt'>>) => {
      commitStore((prev) => ({
        ...prev,
        foodEntries: prev.foodEntries.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      }));
      showToast('Meal entry updated');
    },
    [commitStore, showToast]
  );

  const deleteFoodEntry = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        foodEntries: prev.foodEntries.filter((f) => f.id !== id),
      }));
      showToast('Meal entry deleted', 'info');
    },
    [commitStore, showToast]
  );

  const addWeightEntry = useCallback(
    (weightKg: number, date: string, note?: string) => {
      const record: WeightEntry = {
        id: createId('wt'),
        weightKg: Math.round(weightKg * 10) / 10,
        date,
        note: note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commitStore((prev) => {
        // Keep history safe; if same date already exists, update that date's latest entry
        const existingIdx = prev.weightEntries.findIndex((w) => w.date === date);
        let nextList: WeightEntry[];
        if (existingIdx >= 0) {
          nextList = prev.weightEntries.map((w, i) =>
            i === existingIdx ? { ...w, weightKg: record.weightKg, note: record.note, createdAt: record.createdAt } : w
          );
        } else {
          nextList = [...prev.weightEntries, record];
        }
        nextList.sort((a, b) => a.date.localeCompare(b.date));
        return { ...prev, weightEntries: nextList };
      });
      showToast(`Saved ${record.weightKg.toFixed(1)} kg`);
    },
    [commitStore, showToast]
  );

  const deleteWeightEntry = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        weightEntries: prev.weightEntries.filter((w) => w.id !== id),
      }));
      showToast('Weight record removed', 'info');
    },
    [commitStore, showToast]
  );

  const addWaterEntry = useCallback(
    (amountMl: number, date: string = selectedDate) => {
      const record: WaterEntry = {
        id: createId('water'),
        amountMl: Math.round(amountMl),
        date,
        createdAt: new Date().toISOString(),
      };
      commitStore((prev) => ({
        ...prev,
        waterEntries: [record, ...prev.waterEntries],
      }));
      showToast(`+${record.amountMl} ml logged`);
    },
    [commitStore, selectedDate, showToast]
  );

  const deleteWaterEntry = useCallback(
    (id: string) => {
      commitStore((prev) => ({
        ...prev,
        waterEntries: prev.waterEntries.filter((w) => w.id !== id),
      }));
      showToast('Water entry removed', 'info');
    },
    [commitStore, showToast]
  );

  const saveJournalEntry = useCallback(
    (
      entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): JournalEntry => {
      const now = new Date().toISOString();
      const existing = entry.id
        ? store.journalEntries.find((j) => j.id === entry.id)
        : undefined;
      const saved: JournalEntry = {
        ...entry,
        id: entry.id || createId('jr'),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      commitStore((prev) => ({
        ...prev,
        journalEntries: existing
          ? prev.journalEntries.map((j) => (j.id === saved.id ? saved : j))
          : [saved, ...prev.journalEntries],
      }));
      showToast(existing ? 'Journal entry updated' : 'Journal entry saved');
      return saved;
    },
    [commitStore, showToast, store.journalEntries]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      const target = store.journalEntries.find((j) => j.id === id);
      if (target?.photoAssetId) {
        void deleteMediaAsset(target.photoAssetId);
      }
      commitStore((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.filter((j) => j.id !== id),
      }));
      showToast('Journal entry deleted', 'info');
    },
    [commitStore, showToast, store.journalEntries]
  );

  const coachState = useMemo<CoachState>(
    () => store.coachState || createInitialCoachState(),
    [store.coachState]
  );

  const updateCoachConfig = useCallback(
    (patch: Partial<CoachConfig>) => {
      commitStore((prev) => {
        const current = prev.coachState || createInitialCoachState();
        const nextConfig: CoachConfig = { ...current.config, ...patch };
        return {
          ...prev,
          profile:
            typeof patch.daysPerWeek === 'number'
              ? { ...prev.profile, weeklyWorkoutGoal: patch.daysPerWeek }
              : prev.profile,
          coachState: {
            ...current,
            config: nextConfig,
          },
        };
      });
      showToast('45-min coach plan updated');
    },
    [commitStore, showToast]
  );

  const toggleCoachExercise = useCallback(
    (week: number, dayName: string, exerciseId: string) => {
      const key = `w${week}_${dayName}`;
      commitStore((prev) => {
        const current = prev.coachState || createInitialCoachState();
        const list = current.completedExercises[key] || [];
        const exists = list.includes(exerciseId);
        const nextList = exists ? list.filter((id) => id !== exerciseId) : [...list, exerciseId];
        return {
          ...prev,
          coachState: {
            ...current,
            completedExercises: {
              ...current.completedExercises,
              [key]: nextList,
            },
          },
        };
      });
    },
    [commitStore]
  );

  const toggleCoachDayComplete = useCallback(
    (week: number, dayName: string, focus: string, exerciseCount: number, totalSets: number) => {
      const key = `w${week}_${dayName}`;
      const today = toLocalDateKey();
      let markedDone = false;
      commitStore((prev) => {
        const current = prev.coachState || createInitialCoachState();
        const nextCompletedDays = { ...current.completedDays };
        let nextWorkouts = prev.completedWorkouts;
        if (nextCompletedDays[key]) {
          delete nextCompletedDays[key];
          markedDone = false;
        } else {
          nextCompletedDays[key] = today;
          markedDone = true;
          nextWorkouts = [
            {
              id: createId('cw'),
              planId: `coach_plan_w${week}_${dayName.slice(0, 3).toLowerCase()}`,
              planName: `${dayName} · 45m Coach (${focus})`,
              date: today,
              completedAt: new Date().toISOString(),
              durationMinutes: 45,
              exercisesCompleted: exerciseCount,
              totalSets,
            },
            ...prev.completedWorkouts,
          ];
        }
        return {
          ...prev,
          completedWorkouts: nextWorkouts,
          coachState: {
            ...current,
            completedDays: nextCompletedDays,
          },
        };
      });
      showToast(markedDone ? `${dayName} 45-min workout logged!` : `${dayName} marked pending`, markedDone ? 'success' : 'info');
    },
    [commitStore, showToast]
  );

  const toggleRestDayLogged = useCallback(
    (date: string = toLocalDateKey()) => {
      let added = false;
      commitStore((prev) => {
        const current = prev.coachState || createInitialCoachState();
        const exists = current.restDayDates.includes(date);
        added = !exists;
        return {
          ...prev,
          coachState: {
            ...current,
            restDayDates: exists
              ? current.restDayDates.filter((d) => d !== date)
              : [date, ...current.restDayDates],
          },
        };
      });
      showToast(added ? 'Sunday recovery day logged' : 'Recovery day removed', added ? 'success' : 'info');
    },
    [commitStore, showToast]
  );

  const syncCoachWeekToPlans = useCallback(() => {
    const now = new Date().toISOString();
    commitStore((prev) => {
      const current = prev.coachState || createInitialCoachState();
      const weekPlan = generateCoachWeekPlan(current.config);
      const trainingDays = weekPlan.days.filter((d) => !d.is_rest_day);
      const generatedPlans: WorkoutPlan[] = trainingDays.map((d) => {
        const converted = coachDayToWorkoutPlan(d, weekPlan.week);
        const existing = prev.workoutPlans.find((p) => p.id === converted.id);
        return {
          ...converted,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };
      });
      const generatedIds = new Set(generatedPlans.map((p) => p.id));
      const kept = prev.workoutPlans.filter((p) => !generatedIds.has(p.id));
      return {
        ...prev,
        profile: { ...prev.profile, weeklyWorkoutGoal: 6 },
        workoutPlans: [...generatedPlans, ...kept],
      };
    });
    showToast('Added all 6 days of your 45-min coach plan to My Plans!');
  }, [commitStore, showToast]);

  const exportBackupJson = useCallback(() => storageExportData(), []);

  const replaceStoreWithImport = useCallback(
    (data: HerfitStoreData): boolean => {
      const res = storageImportData(data);
      if (!res.ok) {
        setStorageWarning(res.error || 'Could not save imported backup.');
        showToast(res.error || 'Import failed', 'error');
        return false;
      }
      setStore(data);
      setStorageWarning(null);
      showToast('Backup restored successfully');
      return true;
    },
    [showToast]
  );

  const resetAllAppData = useCallback(
    (keepStarterPlans = true) => {
      const { ok, freshStore, error } = storageClearAllData(keepStarterPlans);
      void clearMediaAssets();
      setStore(freshStore);
      if (!ok && error) {
        setStorageWarning(error);
        showToast(error, 'error');
      } else {
        setStorageWarning(null);
        showToast('All local data cleared', 'info');
      }
    },
    [showToast]
  );

  const value = useMemo<HerfitContextValue>(
    () => ({
      store,
      allExercises,
      activeRoute,
      setActiveRoute,
      selectedDate,
      setSelectedDate,
      storageWarning,
      dismissStorageWarning: () => setStorageWarning(null),
      toast,
      showToast,
      updateProfile,
      saveWorkoutPlan,
      deleteWorkoutPlan,
      logCompletedWorkout,
      deleteCompletedWorkout,
      addCustomExercise,
      deleteCustomExercise,
      addFoodEntry,
      updateFoodEntry,
      deleteFoodEntry,
      addWeightEntry,
      deleteWeightEntry,
      addWaterEntry,
      deleteWaterEntry,
      saveJournalEntry,
      deleteJournalEntry,
      coachState,
      updateCoachConfig,
      toggleCoachExercise,
      toggleCoachDayComplete,
      toggleRestDayLogged,
      syncCoachWeekToPlans,
      exportBackupJson,
      replaceStoreWithImport,
      resetAllAppData,
      refreshDiagnostics: getStorageDiagnostics,
    }),
    [
      store,
      allExercises,
      activeRoute,
      selectedDate,
      storageWarning,
      toast,
      showToast,
      updateProfile,
      saveWorkoutPlan,
      deleteWorkoutPlan,
      logCompletedWorkout,
      deleteCompletedWorkout,
      addCustomExercise,
      deleteCustomExercise,
      addFoodEntry,
      updateFoodEntry,
      deleteFoodEntry,
      addWeightEntry,
      deleteWeightEntry,
      addWaterEntry,
      deleteWaterEntry,
      saveJournalEntry,
      deleteJournalEntry,
      coachState,
      updateCoachConfig,
      toggleCoachExercise,
      toggleCoachDayComplete,
      toggleRestDayLogged,
      syncCoachWeekToPlans,
      exportBackupJson,
      replaceStoreWithImport,
      resetAllAppData,
    ]
  );

  return <HerfitContext.Provider value={value}>{children}</HerfitContext.Provider>;
};

export function useHerfit(): HerfitContextValue {
  const ctx = useContext(HerfitContext);
  if (!ctx) throw new Error('useHerfit must be used within HerfitProvider');
  return ctx;
}
