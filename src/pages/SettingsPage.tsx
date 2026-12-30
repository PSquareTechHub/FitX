import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  HardDrive,
  Trash2,
  Upload,
} from 'lucide-react';
import { useHerfit } from '../context/HerfitContext';
import { HerfitStoreData } from '../types/herfit';
import { formatBytes, parseImportPayload } from '../lib/storage';
import { getMediaCount } from '../lib/indexedDb';
import { toLocalDateKey } from '../lib/dates';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';

export const SettingsPage: React.FC = () => {
  const {
    store,
    updateProfile,
    exportBackupJson,
    replaceStoreWithImport,
    resetAllAppData,
    refreshDiagnostics,
    showToast,
  } = useHerfit();

  // Goals form state
  const [displayName, setDisplayName] = useState(store.profile.displayName);
  const [calorieGoal, setCalorieGoal] = useState(String(store.profile.dailyCalorieGoal));
  const [proteinGoal, setProteinGoal] = useState(String(store.profile.dailyProteinGoal));
  const [carbsGoal, setCarbsGoal] = useState(String(store.profile.dailyCarbsGoal));
  const [fatGoal, setFatGoal] = useState(String(store.profile.dailyFatGoal));
  const [waterGoal, setWaterGoal] = useState(String(store.profile.dailyWaterGoalMl));
  const [weeklyGoal, setWeeklyGoal] = useState(String(store.profile.weeklyWorkoutGoal));

  // Storage diagnostics
  const [diagnostics, setDiagnostics] = useState(() => refreshDiagnostics());
  const [mediaCount, setMediaCount] = useState(0);

  // Import/clear states
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{
    data: HerfitStoreData;
    exportedAt?: string;
    fileName: string;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    setDiagnostics(refreshDiagnostics());
    getMediaCount().then(setMediaCount);
  }, [store, refreshDiagnostics]);

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || 'Beautiful',
      dailyCalorieGoal: Math.max(500, Number(calorieGoal) || 1900),
      dailyProteinGoal: Math.max(0, Number(proteinGoal) || 100),
      dailyCarbsGoal: Math.max(0, Number(carbsGoal) || 210),
      dailyFatGoal: Math.max(0, Number(fatGoal) || 65),
      dailyWaterGoalMl: Math.max(250, Number(waterGoal) || 2250),
      weeklyWorkoutGoal: Math.min(14, Math.max(1, Number(weeklyGoal) || 4)),
    });
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `herfit-backup-${toLocalDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportPayload(text);
      if (!parsed.valid || !parsed.data) {
        setImportError(parsed.error || 'Invalid backup file.');
        return;
      }
      setPendingImport({
        data: parsed.data,
        exportedAt: parsed.exportedAt,
        fileName: file.name,
      });
    } catch {
      setImportError('Could not read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
          Settings &amp; Data Backup
        </h1>
        <p className="mt-1.5 text-sm text-[#6E5B6B]">
          Customize your wellness targets, install HERFIT on your device, and back up your local records anytime.
        </p>
      </div>

      {/* Goals Form */}
      <form onSubmit={handleSaveGoals} className="herfit-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Personal Goals
          </h2>
          <p className="text-xs text-[#927D8E] mt-0.5">
            Used across your daily progress rings and nutrition summaries.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Display name</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Weekly workout goal</span>
            <input
              type="number"
              min={1}
              max={14}
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Daily water goal (ml)</span>
            <input
              type="number"
              min={250}
              max={10000}
              step={50}
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Daily calories (kcal)</span>
            <input
              type="number"
              min={500}
              max={8000}
              value={calorieGoal}
              onChange={(e) => setCalorieGoal(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Protein goal (g)</span>
            <input
              type="number"
              min={0}
              max={500}
              value={proteinGoal}
              onChange={(e) => setProteinGoal(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Carbs / Fat goals (g)</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={800}
                value={carbsGoal}
                onChange={(e) => setCarbsGoal(e.target.value)}
                aria-label="Carbs goal in grams"
                className="w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm font-mono-num outline-none"
              />
              <input
                type="number"
                min={0}
                max={400}
                value={fatGoal}
                onChange={(e) => setFatGoal(e.target.value)}
                aria-label="Fat goal in grams"
                className="w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm font-mono-num outline-none"
              />
            </div>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] rounded-full bg-[#D81B73] px-6 text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
          >
            Save Goals
          </button>
        </div>
      </form>

      {/* Install PWA Card */}
      <section className="herfit-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Install on Home Screen
          </h2>
          <p className="mt-1 text-sm text-[#6E5B6B]">
            Add HERFIT to your phone or desktop for a full-screen, offline-ready experience.
          </p>
        </div>
        <PWAInstallButton variant="card" />
      </section>

      {/* Backup & Restore */}
      <section className="herfit-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Backup &amp; Restore
          </h2>
          <p className="mt-1 text-sm text-[#6E5B6B]">
            Export a complete JSON snapshot of your plans, history, nutrition, weight, hydration, and journal entries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={handleExport}
            className="rounded-2xl bg-[#FFF4F8] p-5 text-left hover:bg-[#FCE4EE] transition-colors flex flex-col gap-3"
          >
            <Download className="h-5 w-5 text-[#D81B73]" />
            <div>
              <p className="text-sm font-semibold text-[#2E232D]">Export Backup JSON</p>
              <p className="mt-0.5 text-xs text-[#6E5B6B]">
                Download all saved records safely to your device.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl bg-[#FFF4F8] p-5 text-left hover:bg-[#FCE4EE] transition-colors flex flex-col gap-3"
          >
            <Upload className="h-5 w-5 text-[#D81B73]" />
            <div>
              <p className="text-sm font-semibold text-[#2E232D]">Import Backup JSON</p>
              <p className="mt-0.5 text-xs text-[#6E5B6B]">
                Validate and restore a previous HERFIT backup.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="rounded-2xl bg-[#FFF4F8] p-5 text-left hover:bg-[#FCE4EE] transition-colors flex flex-col gap-3"
          >
            <Trash2 className="h-5 w-5 text-[#B4445B]" />
            <div>
              <p className="text-sm font-semibold text-[#2E232D]">Clear All Data</p>
              <p className="mt-0.5 text-xs text-[#6E5B6B]">
                Erase all local records after confirmation.
              </p>
            </div>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileSelected}
          className="hidden"
        />

        {importError && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FCE4EE] p-4 text-sm text-[#2E232D]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#B4445B] mt-0.5" />
            <span>{importError}</span>
          </div>
        )}
      </section>

      {/* Local Storage Information Section */}
      <section className="herfit-card-soft p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-[#FCE4EE] flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-[#D81B73]" />
          </div>
          <div>
            <h2 className="font-display text-xl font-medium text-[#2E232D]">
              Local Browser Storage Information
            </h2>
            <p className="text-xs text-[#927D8E]">
              {diagnostics.available ? 'Browser storage is active' : 'Storage unavailable'} ·{' '}
              {formatBytes(diagnostics.bytesUsed)} used in LocalStorage · {mediaCount} photo(s) in IndexedDB
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
          <div className="rounded-2xl bg-[#FFF4F8] p-3">
            <p className="text-[#927D8E]">Workout Plans</p>
            <p className="mt-0.5 font-mono-num text-base font-medium text-[#2E232D]">
              {store.workoutPlans.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF4F8] p-3">
            <p className="text-[#927D8E]">Completed Sessions</p>
            <p className="mt-0.5 font-mono-num text-base font-medium text-[#2E232D]">
              {store.completedWorkouts.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF4F8] p-3">
            <p className="text-[#927D8E]">Meal &amp; Water Logs</p>
            <p className="mt-0.5 font-mono-num text-base font-medium text-[#2E232D]">
              {store.foodEntries.length + store.waterEntries.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF4F8] p-3">
            <p className="text-[#927D8E]">Weight &amp; Journal</p>
            <p className="mt-0.5 font-mono-num text-base font-medium text-[#2E232D]">
              {store.weightEntries.length + store.journalEntries.length}
            </p>
          </div>
        </div>

        <ul className="space-y-1.5 text-xs leading-relaxed text-[#6E5B6B] pt-2 border-t border-[#F2D8E4]">
          <li>
            • All HERFIT records are stored locally inside this browser using LocalStorage (and IndexedDB for optional journal photos). No account, server, or cloud database is used.
          </li>
          <li>
            • Clearing your browser data, cookies, or site storage may permanently erase your saved HERFIT records.
          </li>
          <li>
            • Browser data is specific to this device and browser and is not automatically synced across other devices. Download a JSON backup periodically to keep a personal copy.
          </li>
        </ul>
      </section>

      {/* Import Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingImport)}
        title="Replace existing data with backup?"
        description={
          pendingImport
            ? `Validated "${pendingImport.fileName}"${
                pendingImport.exportedAt
                  ? ` (exported ${new Date(pendingImport.exportedAt).toLocaleDateString()})`
                  : ''
              }. It contains ${pendingImport.data.workoutPlans.length} workout plans, ${pendingImport.data.completedWorkouts.length} completed workouts, ${pendingImport.data.foodEntries.length} food entries, ${pendingImport.data.weightEntries.length} weight records, ${pendingImport.data.waterEntries.length} water logs, and ${pendingImport.data.journalEntries.length} journal entries. Continuing will replace your current browser data.`
            : ''
        }
        confirmLabel="Restore Backup"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) replaceStoreWithImport(pendingImport.data);
          setPendingImport(null);
        }}
      />

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        open={clearConfirmOpen}
        title="Clear all local HERFIT data?"
        description="This will permanently erase your workout history, meals, hydration, weight logs, custom exercises, and journal entries from this browser. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear All Data"
        destructive
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          resetAllAppData(true);
          setClearConfirmOpen(false);
        }}
      />
    </div>
  );
};
