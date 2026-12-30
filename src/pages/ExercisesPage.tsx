import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useHerfit } from '../context/HerfitContext';
import { ExerciseCategory, ExerciseDefinition, ExercisePoseId } from '../types/herfit';
import { ExerciseAnimator } from '../components/exercises/ExerciseAnimator';
import { ThreeExerciseCanvas } from '../components/exercises/ThreeExerciseCanvas';
import { CharacterStudioModal } from '../components/exercises/CharacterStudioModal';

const CATEGORIES: ('All' | ExerciseCategory)[] = [
  'All',
  'Warm-up',
  'Strength',
  'Cardio',
  'Yoga',
  'Stretch',
  'Cool-down',
];

const POSE_OPTIONS: { id: ExercisePoseId; label: string }[] = [
  { id: 'squat', label: 'Squat motion' },
  { id: 'lunge', label: 'Lunge motion' },
  { id: 'glute_bridge', label: 'Glute bridge motion' },
  { id: 'pushup', label: 'Push-up motion' },
  { id: 'plank', label: 'Plank hold' },
  { id: 'jumping_jacks', label: 'Jumping jacks' },
  { id: 'high_knees', label: 'High knees' },
  { id: 'cat_cow', label: 'Cat-cow flow' },
  { id: 'childs_pose', label: "Child's pose" },
  { id: 'deep_breathing', label: 'Deep breathing' },
];

export const ExercisesPage: React.FC = () => {
  const { allExercises, addCustomExercise, deleteCustomExercise, showToast } = useHerfit();
  const [category, setCategory] = useState<'All' | ExerciseCategory>('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ExerciseDefinition | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);

  // Player state
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [resetNonce, setResetNonce] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [repsDone, setRepsDone] = useState(0);
  const [targetDuration, setTargetDuration] = useState(45);
  const [coachMode, setCoachMode] = useState<'3d' | 'guide'>('3d');

  // Custom exercise form state
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<ExerciseCategory>('Strength');
  const [newTarget, setNewTarget] = useState('');
  const [newDuration, setNewDuration] = useState(45);
  const [newReps, setNewReps] = useState(12);
  const [newPose, setNewPose] = useState<ExercisePoseId>('squat');
  const [newInstruction, setNewInstruction] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      const catOk = category === 'All' || ex.category === category;
      const qOk =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.targetMuscles.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allExercises, category, query]);

  const openExercise = (ex: ExerciseDefinition) => {
    setSelected(ex);
    setTargetDuration(ex.defaultDurationSec);
    setTimeLeft(ex.defaultDurationSec);
    setRepsDone(0);
    setSpeed(1);
    setIsPlaying(true);
    setResetNonce((n) => n + 1);
  };

  useEffect(() => {
    if (!selected || !isPlaying || timeLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selected, isPlaying, timeLeft]);

  const handleReplay = () => {
    setTimeLeft(targetDuration);
    setRepsDone(0);
    setResetNonce((n) => n + 1);
    setIsPlaying(true);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCustomExercise({
      name: newName.trim(),
      category: newCat,
      targetMuscles: newTarget.trim() || 'Full body',
      difficulty: 'Moderate',
      defaultDurationSec: Math.max(10, Number(newDuration) || 45),
      defaultReps: Math.max(1, Number(newReps) || 12),
      repCycleSec: 2.5,
      poseId: newPose,
      equipment: 'None',
      breathingTip: 'Maintain smooth, steady breathing throughout each repetition.',
      instructions: newInstruction.trim()
        ? newInstruction
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['Move with calm control and keep your core lightly engaged.'],
    });
    setNewName('');
    setNewTarget('');
    setNewInstruction('');
    setShowAddForm(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
            Animated Exercise Library
          </h1>
          <p className="mt-1.5 text-sm text-[#6E5B6B]">
            Smooth animated movements across warm-ups, strength, cardio, yoga, stretch, and cool-down.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#FCE4EE] px-5 py-2.5 text-sm font-medium text-[#8C0E75] hover:bg-[#F8BBD0] transition-colors whitespace-nowrap"
          >
            <Box className="h-4 w-4" />
            <span>3D Character Studio</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Exercise</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="herfit-card-soft p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#D81B73] text-white'
                    : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE] hover:text-[#2E232D]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="h-4 w-4 text-[#927D8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movements..."
            className="w-full min-h-[42px] rounded-full bg-[#FFF4F8] pl-10 pr-4 text-sm text-[#2E232D] placeholder:text-[#927D8E] outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="herfit-card p-10 text-center">
          <p className="font-display text-xl text-[#2E232D]">No matching exercises</p>
          <p className="mt-1.5 text-sm text-[#6E5B6B]">
            Try another category or clear your search filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ex) => (
            <motion.div
              key={ex.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.16 }}
              className="herfit-card overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => openExercise(ex)}
                className="w-full bg-gradient-to-b from-[#FFF4F8] to-white px-4 pt-4 pb-2 cursor-pointer"
                aria-label={`Open animated player for ${ex.name}`}
              >
                <div className="aspect-[12/10] w-full">
                  <ExerciseAnimator
                    poseId={ex.poseId}
                    isPlaying={true}
                    cycleSec={ex.repCycleSec}
                  />
                </div>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#D81B73]">
                      {ex.category} · {ex.difficulty}
                    </span>
                    {ex.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteCustomExercise(ex.id)}
                        aria-label={`Delete ${ex.name}`}
                        className="p-1.5 rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-medium text-[#2E232D]">
                    {ex.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#6E5B6B]">{ex.targetMuscles}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#F2D8E4]">
                  <span className="font-mono-num text-xs text-[#6E5B6B]">
                    {ex.defaultDurationSec}s · {ex.defaultReps} reps
                  </span>
                  <button
                    type="button"
                    onClick={() => openExercise(ex)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#FCE4EE] px-4 py-1.5 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0] transition-colors"
                  >
                    <Play className="h-3 w-3 text-[#D81B73]" />
                    <span>Practice</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Interactive Animated Player Modal */}
      <AnimatePresence>
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exercise-player-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 bg-[#2E232D]/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-[28px] bg-white shadow-2xl grid grid-cols-1 lg:grid-cols-12"
            >
              {/* Animation Stage */}
              <div className="lg:col-span-6 bg-gradient-to-b from-[#FFF4F8] to-[#FCE4EE]/50 p-6 flex flex-col items-center justify-between gap-4">
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setCoachMode('3d')}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                        coachMode === '3d'
                          ? 'bg-[#8C0E75] text-white'
                          : 'text-[#6E5B6B] hover:bg-[#FCE4EE]'
                      }`}
                    >
                      3D Live
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoachMode('guide')}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                        coachMode === 'guide'
                          ? 'bg-[#8C0E75] text-white'
                          : 'text-[#6E5B6B] hover:bg-[#FCE4EE]'
                      }`}
                    >
                      Motion Guide
                    </button>
                  </div>
                  <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-sm">
                    {[0.75, 1, 1.25].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-mono-num transition-colors ${
                          speed === s
                            ? 'bg-[#D81B73] text-white'
                            : 'text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-full max-w-[360px] aspect-square max-h-[380px]">
                  {coachMode === '3d' ? (
                    <ThreeExerciseCanvas
                      poseId={selected.poseId}
                      isPlaying={isPlaying}
                      cycleSec={selected.repCycleSec}
                      speed={speed}
                      resetNonce={resetNonce}
                      onRepComplete={() => setRepsDone((r) => r + 1)}
                    />
                  ) : (
                    <ExerciseAnimator
                      poseId={selected.poseId}
                      isPlaying={isPlaying}
                      cycleSec={selected.repCycleSec}
                      speed={speed}
                      resetNonce={resetNonce}
                      showCycleRing={true}
                      mode="guide"
                      onRepComplete={() => setRepsDone((r) => r + 1)}
                    />
                  )}
                </div>

                {/* Live Counters & Transport Controls */}
                <div className="w-full space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                      <p className="text-[11px] text-[#927D8E]">Timer</p>
                      <p className="font-mono-num text-2xl font-medium text-[#2E232D]">
                        {formatTimer(timeLeft)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                      <p className="text-[11px] text-[#927D8E]">Reps Completed</p>
                      <p className="font-mono-num text-2xl font-medium text-[#2E232D]">
                        {repsDone} / {selected.defaultReps}
                      </p>
                    </div>
                  </div>

                  {/* Duration Adjuster */}
                  <div className="flex items-center justify-center gap-2">
                    {[30, 45, 60, 90].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setTargetDuration(d);
                          setTimeLeft(d);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-mono-num transition-colors ${
                          targetDuration === d
                            ? 'bg-white text-[#2E232D] font-medium shadow-sm'
                            : 'text-[#6E5B6B] hover:bg-white/60'
                        }`}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D81B73] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{isPlaying ? 'Pause' : timeLeft === 0 ? 'Resume' : 'Play'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReplay}
                      aria-label="Replay exercise"
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#2E232D] shadow-sm hover:bg-[#FCE4EE] transition-colors"
                    >
                      <RotateCcw className="h-4 w-4 text-[#D81B73]" />
                      <span>Replay</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Instructions Panel */}
              <div className="lg:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2
                        id="exercise-player-title"
                        className="font-display text-2xl font-medium text-[#2E232D]"
                      >
                        {selected.name}
                      </h2>
                      <p className="mt-1 text-sm text-[#6E5B6B]">
                        Targets: {selected.targetMuscles}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label="Close player"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE] shrink-0"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-6">
                    <h3 className="text-sm font-semibold text-[#2E232D]">
                      How to perform
                    </h3>
                    <ol className="mt-3 space-y-3">
                      {selected.instructions.map((step, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-[#6E5B6B]">
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FCE4EE] font-mono-num text-[11px] font-medium text-[#D81B73]">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-6 rounded-2xl bg-[#FFF4F8] p-4">
                    <p className="text-xs font-semibold text-[#D81B73]">Breathing cue</p>
                    <p className="mt-1 text-sm text-[#2E232D] leading-relaxed">
                      {selected.breathingTip}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#F2D8E4]">
                  <button
                    type="button"
                    onClick={() => setRepsDone((r) => r + 1)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#FCE4EE] px-4 py-2 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#D81B73]" />
                    <span>Count Rep</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="min-h-[42px] rounded-full px-5 py-2 text-sm font-medium text-[#6E5B6B] hover:bg-[#FFF4F8]"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Custom Exercise Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddForm(false)}
              className="absolute inset-0 bg-[#2E232D]/35 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onSubmit={handleCreateCustom}
              className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-[#2E232D]">
                  Add Custom Exercise
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Exercise name</span>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Pulse Sumo Squat"
                  className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Category</span>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as ExerciseCategory)}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Motion animation</span>
                  <select
                    value={newPose}
                    onChange={(e) => setNewPose(e.target.value as ExercisePoseId)}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  >
                    {POSE_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Target muscles</span>
                <input
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  placeholder="e.g., Glutes, inner thighs"
                  className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Duration (sec)</span>
                  <input
                    type="number"
                    min={10}
                    max={600}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Default reps</span>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={newReps}
                    onChange={(e) => setNewReps(Number(e.target.value))}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">
                  Instructions (one step per line)
                </span>
                <textarea
                  rows={3}
                  value={newInstruction}
                  onChange={(e) => setNewInstruction(e.target.value)}
                  placeholder="Stand tall with feet wide...&#10;Lower smoothly..."
                  className="mt-1.5 w-full rounded-2xl bg-[#FFF4F8] p-3.5 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[42px] rounded-full px-5 text-sm font-medium text-[#6E5B6B] hover:bg-[#FFF4F8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-full bg-[#D81B73] px-6 text-sm font-medium text-white hover:bg-[#B91562]"
                >
                  Save Exercise
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
      <CharacterStudioModal
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
        onNotify={showToast}
      />
    </div>
  );
};
