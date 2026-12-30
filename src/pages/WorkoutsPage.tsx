import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useHerfit } from '../context/HerfitContext';
import { PlannedExercise, Weekday, WorkoutPlan } from '../types/herfit';
import { createId, formatShortDate, toLocalDateKey } from '../lib/dates';
import { ThreeExerciseCanvas } from '../components/exercises/ThreeExerciseCanvas';
import { CoachPlanView } from '../components/workouts/CoachPlanView';
import { ConfirmModal } from '../components/ui/ConfirmModal';

const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type Tab = 'coach' | 'plans' | 'schedule' | 'history';

export const WorkoutsPage: React.FC = () => {
  const {
    store,
    allExercises,
    saveWorkoutPlan,
    deleteWorkoutPlan,
    logCompletedWorkout,
    deleteCompletedWorkout,
  } = useHerfit();

  const [tab, setTab] = useState<Tab>('coach');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutPlan | null>(null);

  // Plan editor state
  const [name, setName] = useState('');
  const [focus, setFocus] = useState('');
  const [minutes, setMinutes] = useState(25);
  const [days, setDays] = useState<Weekday[]>(['Mon', 'Wed', 'Fri']);
  const [exercises, setExercises] = useState<PlannedExercise[]>([]);
  const [pickerExId, setPickerExId] = useState(allExercises[0]?.id || '');

  // Active workout runner
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [checkedSets, setCheckedSets] = useState<Record<string, boolean>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [runnerPaused, setRunnerPaused] = useState(false);
  const [activeExIdx, setActiveExIdx] = useState(0);
  const [restSecLeft, setRestSecLeft] = useState<number | null>(null);
  const [restRunning, setRestRunning] = useState(false);

  // Standalone quick rest timer on plans view
  const [quickRestDuration, setQuickRestDuration] = useState(45);
  const [quickRestLeft, setQuickRestLeft] = useState(45);
  const [quickRestActive, setQuickRestActive] = useState(false);

  useEffect(() => {
    if (!quickRestActive || quickRestLeft <= 0) return;
    const t = window.setInterval(() => {
      setQuickRestLeft((p) => {
        if (p <= 1) {
          setQuickRestActive(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [quickRestActive, quickRestLeft]);

  useEffect(() => {
    if (!activePlan || runnerPaused) return;
    const t = window.setInterval(() => setElapsedSec((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [activePlan, runnerPaused]);

  useEffect(() => {
    if (!restRunning || restSecLeft === null || restSecLeft <= 0) return;
    const t = window.setInterval(() => {
      setRestSecLeft((p) => {
        if (p === null || p <= 1) {
          setRestRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restRunning, restSecLeft]);

  const openCreatePlan = () => {
    setEditingId(undefined);
    setName('');
    setFocus('Full Body');
    setMinutes(25);
    setDays(['Mon', 'Wed', 'Fri']);
    setExercises([]);
    setPickerExId(allExercises[0]?.id || '');
    setEditorOpen(true);
  };

  const openEditPlan = (plan: WorkoutPlan) => {
    setEditingId(plan.id);
    setName(plan.name);
    setFocus(plan.focus);
    setMinutes(plan.estimatedMinutes);
    setDays([...plan.scheduledDays]);
    setExercises(plan.exercises.map((ex) => ({ ...ex })));
    setPickerExId(allExercises[0]?.id || '');
    setEditorOpen(true);
  };

  const toggleDay = (day: Weekday) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addExerciseToPlan = () => {
    const found = allExercises.find((e) => e.id === pickerExId);
    if (!found) return;
    setExercises((prev) => [
      ...prev,
      {
        id: createId('pex'),
        exerciseId: found.id,
        name: found.name,
        category: found.category,
        sets: 3,
        reps: found.defaultReps,
        durationSec: found.defaultDurationSec,
        restSec: 30,
      },
    ]);
  };

  const updatePlannedEx = (id: string, patch: Partial<PlannedExercise>) => {
    setExercises((prev) => prev.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  };

  const removePlannedEx = (id: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== id));
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveWorkoutPlan({
      id: editingId,
      name: name.trim(),
      focus: focus.trim() || 'Balanced',
      estimatedMinutes: Math.max(5, Number(minutes) || 25),
      scheduledDays: days,
      exercises,
    });
    setEditorOpen(false);
  };

  const startSession = (plan: WorkoutPlan) => {
    setActivePlan(plan);
    setCheckedSets({});
    setElapsedSec(0);
    setRunnerPaused(false);
    setActiveExIdx(0);
    setRestSecLeft(null);
    setRestRunning(false);
  };

  const toggleSet = (exId: string, setIdx: number, restSec: number) => {
    const key = `${exId}_${setIdx}`;
    setCheckedSets((prev) => {
      const nextVal = !prev[key];
      if (nextVal && restSec > 0) {
        setRestSecLeft(restSec);
        setRestRunning(true);
      }
      return { ...prev, [key]: nextVal };
    });
  };

  const finishSession = () => {
    if (!activePlan) return;
    const totalSetsChecked = Object.values(checkedSets).filter(Boolean).length;
    const completedExCount = activePlan.exercises.filter((ex) =>
      Array.from({ length: ex.sets }).some((_, idx) => checkedSets[`${ex.id}_${idx}`])
    ).length;

    logCompletedWorkout({
      planId: activePlan.id,
      planName: activePlan.name,
      date: toLocalDateKey(),
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      exercisesCompleted: completedExCount || activePlan.exercises.length,
      totalSets: totalSetsChecked || activePlan.exercises.reduce((a, b) => a + b.sets, 0),
    });
    setActivePlan(null);
    setTab('history');
  };

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const sortedHistory = useMemo(
    () =>
      [...store.completedWorkouts].sort((a, b) =>
        b.completedAt.localeCompare(a.completedAt)
      ),
    [store.completedWorkouts]
  );

  const activePlannedEx = activePlan?.exercises[activeExIdx];
  const activeExDef = activePlannedEx
    ? allExercises.find((e) => e.id === activePlannedEx.exerciseId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
            Workout Planner
          </h1>
          <p className="mt-1.5 text-sm text-[#6E5B6B]">
            Build custom routines, schedule your week, use rest timers, and log completed sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreatePlan}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Workout Plan</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white p-1.5 shadow-sm">
        {(
          [
            { id: 'coach', label: '45-Min Coach' },
            { id: 'plans', label: `My Plans (${store.workoutPlans.length})` },
            { id: 'schedule', label: 'Weekly Schedule' },
            { id: 'history', label: `History (${store.completedWorkouts.length})` },
          ] as { id: Tab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#8C0E75] text-white'
                : 'text-[#6E5B6B] hover:text-[#2E232D] hover:bg-[#FCE4EE]/60'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 45-MIN PERSONAL COACH TAB */}
      {tab === 'coach' && <CoachPlanView onStartDaySession={startSession} />}

      {/* PLANS TAB */}
      {tab === 'plans' && (
        <div className="space-y-6">
          {/* Quick Rest Timer Strip */}
          <div className="herfit-card-soft p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#FCE4EE] flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5 text-[#D81B73]" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#927D8E]">Rest Timer</p>
                <p className="font-mono-num text-2xl font-medium text-[#2E232D]">
                  {formatSec(quickRestLeft)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[30, 45, 60, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setQuickRestDuration(sec);
                    setQuickRestLeft(sec);
                    setQuickRestActive(false);
                  }}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-mono-num transition-colors ${
                    quickRestDuration === sec
                      ? 'bg-[#FCE4EE] text-[#2E232D] font-medium'
                      : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]/60'
                  }`}
                >
                  {sec}s
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (quickRestLeft === 0) setQuickRestLeft(quickRestDuration);
                  setQuickRestActive((a) => !a);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#D81B73] px-4 text-xs font-medium text-white hover:bg-[#B91562]"
              >
                {quickRestActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{quickRestActive ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickRestActive(false);
                  setQuickRestLeft(quickRestDuration);
                }}
                aria-label="Reset rest timer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {store.workoutPlans.length === 0 ? (
            <div className="herfit-card p-10 text-center">
              <p className="font-display text-2xl text-[#2E232D]">Create your first plan</p>
              <p className="mt-2 text-sm text-[#6E5B6B]">
                Combine exercises from the library with your preferred sets, reps, and rest times.
              </p>
              <button
                type="button"
                onClick={openCreatePlan}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#D81B73] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B91562]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Workout Plan</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {store.workoutPlans.map((plan) => (
                <div key={plan.id} className="herfit-card p-6 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#D81B73]">
                          {plan.focus} · {plan.estimatedMinutes} min
                        </p>
                        <h2 className="mt-1 font-display text-xl font-medium text-[#2E232D] truncate">
                          {plan.name}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPlan(plan)}
                          aria-label={`Edit ${plan.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(plan)}
                          aria-label={`Delete ${plan.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-[#6E5B6B]">
                      {plan.scheduledDays.length > 0
                        ? `Scheduled: ${plan.scheduledDays.join(' · ')}`
                        : 'Unscheduled flexible routine'}
                    </p>

                    <ul className="mt-4 space-y-2 border-t border-[#F2D8E4] pt-3">
                      {plan.exercises.slice(0, 4).map((ex) => (
                        <li
                          key={ex.id}
                          className="flex items-center justify-between gap-2 text-xs text-[#2E232D]"
                        >
                          <span className="truncate">{ex.name}</span>
                          <span className="font-mono-num text-[#927D8E] shrink-0">
                            {ex.sets}×{ex.reps}
                          </span>
                        </li>
                      ))}
                      {plan.exercises.length > 4 && (
                        <li className="text-xs text-[#927D8E]">
                          +{plan.exercises.length - 4} more exercises
                        </li>
                      )}
                      {plan.exercises.length === 0 && (
                        <li className="text-xs text-[#927D8E]">No exercises added yet.</li>
                      )}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => startSession(plan)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FCE4EE] px-5 py-2.5 text-sm font-medium text-[#2E232D] hover:bg-[#F8BBD0] transition-colors"
                  >
                    <Play className="h-4 w-4 text-[#D81B73]" />
                    <span>Start Session</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* WEEKLY SCHEDULE TAB */}
      {tab === 'schedule' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {WEEKDAYS.map((day) => {
            const plansForDay = store.workoutPlans.filter((p) =>
              p.scheduledDays.includes(day)
            );
            return (
              <div key={day} className="herfit-card-soft p-4 flex flex-col gap-3 min-h-[160px]">
                <div className="flex items-center justify-between border-b border-[#F2D8E4] pb-2">
                  <span className="font-display text-lg font-medium text-[#2E232D]">{day}</span>
                  <span className="font-mono-num text-[11px] text-[#927D8E]">
                    {plansForDay.length}
                  </span>
                </div>
                {plansForDay.length === 0 ? (
                  <p className="text-xs text-[#927D8E] mt-2">Rest day</p>
                ) : (
                  <div className="space-y-2">
                    {plansForDay.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => startSession(p)}
                        className="w-full text-left rounded-xl bg-[#FFF4F8] p-2.5 hover:bg-[#FCE4EE] transition-colors"
                      >
                        <p className="text-xs font-medium text-[#2E232D] leading-snug">
                          {p.name}
                        </p>
                        <p className="mt-1 font-mono-num text-[10px] text-[#6E5B6B]">
                          {p.estimatedMinutes} min
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* HISTORY TAB */}
      {tab === 'history' && (
        <div className="herfit-card overflow-hidden">
          {sortedHistory.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-2xl text-[#2E232D]">No completed workouts yet</p>
              <p className="mt-2 text-sm text-[#6E5B6B]">
                Start any workout plan and tap Finish Workout to save your real progress here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F2D8E4]">
              {sortedHistory.map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FFF4F8]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#2E232D] truncate">
                      {item.planName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#6E5B6B] tabular-nums">
                      {formatShortDate(item.date)} · {item.durationMinutes} min ·{' '}
                      {item.exercisesCompleted} exercises · {item.totalSets} sets
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCompletedWorkout(item.id)}
                    aria-label="Delete workout record"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B] shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Workout Session Runner Modal */}
      <AnimatePresence>
        {activePlan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#2E232D]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              className="relative z-10 w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-[28px] bg-white shadow-2xl grid grid-cols-1 lg:grid-cols-12"
            >
              {/* Left Animated Preview + Timer */}
              <div className="lg:col-span-5 bg-gradient-to-b from-[#FFF4F8] to-[#FCE4EE]/60 p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#D81B73]">Active Session</p>
                    <h2 className="font-display text-xl font-medium text-[#2E232D]">
                      {activePlan.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePlan(null)}
                    aria-label="Close session"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#6E5B6B] hover:bg-[#FCE4EE]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {activeExDef ? (
                  <div className="w-full max-w-[300px] mx-auto aspect-square">
                    <ThreeExerciseCanvas
                      poseId={activeExDef.poseId}
                      isPlaying={!runnerPaused}
                      cycleSec={activeExDef.repCycleSec}
                    />
                  </div>
                ) : (
                  <div className="py-12 text-center text-sm text-[#6E5B6B]">
                    Track your sets on the right and save when done.
                  </div>
                )}

                <div className="space-y-3">
                  <div className="rounded-2xl bg-white p-4 flex items-center justify-between shadow-sm">
                    <div>
                      <p className="text-[11px] text-[#927D8E]">Elapsed Time</p>
                      <p className="font-mono-num text-2xl font-medium text-[#2E232D]">
                        {formatSec(elapsedSec)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRunnerPaused((p) => !p)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FCE4EE] text-[#D81B73]"
                    >
                      {runnerPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    </button>
                  </div>

                  {restSecLeft !== null && (
                    <div className="rounded-2xl bg-[#2E232D] p-4 flex items-center justify-between text-white">
                      <div>
                        <p className="text-[11px] text-[#F8BBD0]">Rest Countdown</p>
                        <p className="font-mono-num text-xl font-medium">
                          {formatSec(restSecLeft)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRestSecLeft(null);
                          setRestRunning(false);
                        }}
                        className="rounded-full bg-white/15 px-3 py-1.5 text-xs hover:bg-white/25"
                      >
                        Skip
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Checklist */}
              <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  {activePlan.exercises.length === 0 ? (
                    <p className="text-sm text-[#6E5B6B]">
                      This plan has no exercises yet. Tap Finish Workout whenever you want to log it.
                    </p>
                  ) : (
                    activePlan.exercises.map((ex, idx) => (
                      <div
                        key={ex.id}
                        onClick={() => setActiveExIdx(idx)}
                        className={`rounded-2xl p-4 cursor-pointer transition-colors ${
                          activeExIdx === idx ? 'bg-[#FCE4EE]/60' : 'bg-[#FFF4F8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#2E232D]">{ex.name}</p>
                          <span className="font-mono-num text-xs text-[#6E5B6B]">
                            {ex.reps} reps · {ex.restSec}s rest
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {Array.from({ length: ex.sets }).map((_, setIdx) => {
                            const done = Boolean(checkedSets[`${ex.id}_${setIdx}`]);
                            return (
                              <button
                                key={setIdx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSet(ex.id, setIdx, ex.restSec);
                                }}
                                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                                  done
                                    ? 'bg-[#D81B73] text-white'
                                    : 'bg-white text-[#2E232D] hover:bg-[#FCE4EE]'
                                }`}
                              >
                                {done && <Check className="h-3.5 w-3.5" />}
                                <span>Set {setIdx + 1}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F2D8E4]">
                  <button
                    type="button"
                    onClick={() => setActivePlan(null)}
                    className="min-h-[44px] rounded-full px-5 text-sm font-medium text-[#6E5B6B] hover:bg-[#FFF4F8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={finishSession}
                    className="min-h-[44px] rounded-full bg-[#D81B73] px-6 text-sm font-medium text-white hover:bg-[#B91562]"
                  >
                    Finish &amp; Save Workout
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Plan Editor Modal */}
      <AnimatePresence>
        {editorOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditorOpen(false)}
              className="absolute inset-0 bg-[#2E232D]/35 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onSubmit={handleSavePlan}
              className="relative z-10 w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-[#2E232D]">
                  {editingId ? 'Edit Workout Plan' : 'Create Workout Plan'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Plan name</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Sculpt & Tone"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Est. minutes</span>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Focus area</span>
                <input
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="e.g., Glutes & Core"
                  className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-[#6E5B6B]">Schedule days</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const active = days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`min-h-[38px] min-w-[48px] rounded-full px-3 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#D81B73] text-white'
                            : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add exercise picker */}
              <div className="rounded-2xl bg-[#FFF4F8] p-4 space-y-3">
                <span className="text-xs font-semibold text-[#2E232D]">Add exercises</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={pickerExId}
                    onChange={(e) => setPickerExId(e.target.value)}
                    className="flex-1 min-h-[44px] rounded-2xl bg-white px-3 text-sm outline-none"
                  >
                    {allExercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.category})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addExerciseToPlan}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#FCE4EE] px-5 text-sm font-medium text-[#2E232D] hover:bg-[#F8BBD0] shrink-0"
                  >
                    <Plus className="h-4 w-4 text-[#D81B73]" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="space-y-2.5 pt-1">
                  {exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-2xl bg-white p-3 grid grid-cols-12 gap-2 items-center"
                    >
                      <div className="col-span-12 sm:col-span-4 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#2E232D] truncate">
                          {ex.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removePlannedEx(ex.id)}
                          className="sm:hidden p-1 text-[#927D8E] hover:text-[#B4445B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="col-span-4 sm:col-span-2 text-[10px] text-[#927D8E]">
                        Sets
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={ex.sets}
                          onChange={(e) =>
                            updatePlannedEx(ex.id, { sets: Math.max(1, Number(e.target.value)) })
                          }
                          className="mt-0.5 w-full rounded-xl bg-[#FFF4F8] px-2 py-1.5 text-xs font-mono-num text-[#2E232D]"
                        />
                      </label>
                      <label className="col-span-4 sm:col-span-2 text-[10px] text-[#927D8E]">
                        Reps
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={ex.reps}
                          onChange={(e) =>
                            updatePlannedEx(ex.id, { reps: Math.max(1, Number(e.target.value)) })
                          }
                          className="mt-0.5 w-full rounded-xl bg-[#FFF4F8] px-2 py-1.5 text-xs font-mono-num text-[#2E232D]"
                        />
                      </label>
                      <label className="col-span-4 sm:col-span-3 text-[10px] text-[#927D8E]">
                        Rest (s)
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={ex.restSec}
                          onChange={(e) =>
                            updatePlannedEx(ex.id, {
                              restSec: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="mt-0.5 w-full rounded-xl bg-[#FFF4F8] px-2 py-1.5 text-xs font-mono-num text-[#2E232D]"
                        />
                      </label>
                      <div className="hidden sm:flex sm:col-span-1 justify-end">
                        <button
                          type="button"
                          onClick={() => removePlannedEx(ex.id)}
                          aria-label="Remove exercise"
                          className="p-1.5 rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {exercises.length === 0 && (
                    <p className="text-xs text-[#927D8E] text-center py-2">
                      Add exercises above to build your routine.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[44px] rounded-full px-5 text-sm font-medium text-[#6E5B6B] hover:bg-[#FFF4F8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full bg-[#D81B73] px-6 text-sm font-medium text-white hover:bg-[#B91562]"
                >
                  Save Plan
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete workout plan?"
        description={`"${deleteTarget?.name}" will be removed from your planner. Past completed workout records will stay safely in your history.`}
        confirmLabel="Delete Plan"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteWorkoutPlan(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
