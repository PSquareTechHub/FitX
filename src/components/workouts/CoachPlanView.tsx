import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Download,
  Dumbbell,
  Flame,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useHerfit } from '../../context/HerfitContext';
import {
  ALL_COACH_EQUIPMENT,
  ALL_COACH_GOALS,
  PUSHUP_LADDER,
  coachDayToWorkoutPlan,
  exportCoachPlanJson,
  generateCoachWeekPlan,
  getOverloadRecommendation,
  selectPushUpIndex,
} from '../../data/coachPlan';
import {
  CoachDay,
  CoachEquipment,
  CoachExercise,
  CoachGoal,
  CoachLevel,
  CoachRecoveryStatus,
  Weekday,
  WorkoutPlan,
} from '../../types/herfit';
import { toLocalDateKey } from '../../lib/dates';
import { ProgressRing } from '../ui/ProgressRing';
import { ThreeExerciseCanvas } from '../exercises/ThreeExerciseCanvas';

function getTodayWeekday(): Weekday {
  const map: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[new Date().getDay()] || 'Mon';
}

interface CoachPlanViewProps {
  onStartDaySession: (plan: WorkoutPlan) => void;
}

export const CoachPlanView: React.FC<CoachPlanViewProps> = ({ onStartDaySession }) => {
  const {
    store,
    coachState,
    updateCoachConfig,
    toggleCoachExercise,
    toggleCoachDayComplete,
    toggleRestDayLogged,
    syncCoachWeekToPlans,
    showToast,
  } = useHerfit();

  const { config, completedExercises, completedDays, restDayDates } = coachState;
  const [selectedDayShort, setSelectedDayShort] = useState<Weekday>(() => getTodayWeekday());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [expandedExId, setExpandedExId] = useState<string | null>(null);
  const [previewEx, setPreviewEx] = useState<CoachExercise | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);

  const weekPlan = useMemo(() => generateCoachWeekPlan(config), [config]);
  const selectedDay: CoachDay = useMemo(
    () => weekPlan.days.find((d) => d.shortDay === selectedDayShort) || weekPlan.days[0],
    [weekPlan, selectedDayShort]
  );

  const overloadTip = useMemo(
    () => getOverloadRecommendation(config, store.completedWorkouts),
    [config, store.completedWorkouts]
  );

  const activePushUpIdx = selectPushUpIndex(
    config.level,
    config.currentWeek,
    config.recoveryStatus
  );

  const trainingDays = useMemo(
    () => weekPlan.days.filter((d) => !d.is_rest_day),
    [weekPlan]
  );

  const completedCount = useMemo(
    () =>
      trainingDays.filter((d) => Boolean(completedDays[`w${config.currentWeek}_${d.day}`])).length,
    [trainingDays, completedDays, config.currentWeek]
  );

  const completionPct = Math.round((completedCount / Math.max(1, trainingDays.length)) * 100);
  const todayKey = toLocalDateKey();
  const isTodayRestLogged = restDayDates.includes(todayKey);

  const dayKey = `w${config.currentWeek}_${selectedDay.day}`;
  const checkedIds = useMemo(
    () => new Set(completedExercises[dayKey] || []),
    [completedExercises, dayKey]
  );
  const isDayDone = Boolean(completedDays[dayKey]);

  const totalExercisesInDay = useMemo(
    () => selectedDay.sections.reduce((acc, s) => acc + s.exercises.length, 0),
    [selectedDay]
  );
  const totalSetsInDay = useMemo(
    () =>
      selectedDay.sections.reduce(
        (acc, s) => acc + s.exercises.reduce((sum, ex) => sum + ex.sets, 0),
        0
      ),
    [selectedDay]
  );

  const jsonOutput = useMemo(
    () => exportCoachPlanJson(weekPlan, completedDays, config.currentWeek),
    [weekPlan, completedDays, config.currentWeek]
  );

  const toggleEquipment = (item: CoachEquipment) => {
    const exists = config.equipment.includes(item);
    const next = exists
      ? config.equipment.filter((e) => e !== item)
      : [...config.equipment, item];
    if (next.length === 0) {
      showToast('Keep at least one equipment option enabled', 'info');
      return;
    }
    updateCoachConfig({ equipment: next });
  };

  const toggleGoal = (goal: CoachGoal) => {
    const exists = config.goals.includes(goal);
    const next = exists
      ? config.goals.filter((g) => g !== goal)
      : [...config.goals, goal];
    if (next.length === 0) {
      showToast('Select at least one fitness goal', 'info');
      return;
    }
    updateCoachConfig({ goals: next });
  };

  const handleStartSession = () => {
    const now = new Date().toISOString();
    const converted = coachDayToWorkoutPlan(selectedDay, config.currentWeek);
    onStartDaySession({
      ...converted,
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      showToast('Workout JSON copied to clipboard');
    } catch {
      showToast('Copy failed — use Download JSON instead', 'error');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `herfit-coach-week-${config.currentWeek}-45min.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('JSON plan downloaded');
  };

  return (
    <div className="space-y-5">
      {/* Top Berry Hero Summary Card */}
      <div className="herfit-card-berry p-5 sm:p-6 text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="rounded-full bg-white/20 px-3 py-1">
                6 Days / Week · Sun Recovery
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-mono-num">
                <Clock className="h-3.5 w-3.5" />
                45 min / day
              </span>
              <span className="rounded-full bg-white/20 px-3 py-1">
                {config.level}
              </span>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight">
                Personal 45-Min Coach Plan
              </h2>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() =>
                    updateCoachConfig({ currentWeek: Math.max(1, config.currentWeek - 1) })
                  }
                  aria-label="Previous week"
                  className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-mono-num font-medium">
                  Week {config.currentWeek}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCoachConfig({ currentWeek: Math.min(8, config.currentWeek + 1) })
                  }
                  aria-label="Next week"
                  className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="text-sm text-white/85">
              Focus: {weekPlan.goal} · Warm-up 5m, Strength 20m, Cardio 15m, Cooldown 5m.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCustomizeOpen((o) => !o)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#8C0E75] hover:bg-[#FFF4F8] transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{customizeOpen ? 'Close Customize' : 'Customize'}</span>
              </button>
              <button
                type="button"
                onClick={syncCoachWeekToPlans}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white hover:bg-white/30 transition-colors"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Add 6 Days to My Plans</span>
              </button>
              <button
                type="button"
                onClick={() => setJsonModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white hover:bg-white/30 transition-colors"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>View JSON</span>
              </button>
            </div>
          </div>

          {/* Weekly Completion Progress Ring */}
          <div className="flex items-center gap-4 self-start lg:self-center rounded-3xl bg-white/15 px-5 py-4">
            <ProgressRing
              value={completionPct}
              size={84}
              strokeWidth={8}
              trackColor="rgba(255,255,255,0.28)"
              color="#FFFFFF"
            >
              <span className="font-mono-num text-lg font-semibold text-white">
                {completionPct}%
              </span>
            </ProgressRing>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/75">
                Week {config.currentWeek} Progress
              </p>
              <p className="font-mono-num text-xl font-medium">
                {completedCount} / 6 Days
              </p>
              <p className="text-[11px] text-white/80">
                {completedCount * 45} / 270 min
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Personalization Controls */}
      <AnimatePresence>
        {customizeOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="herfit-card-soft p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#927D8E]">
                    Experience Level
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(['Beginner', 'Intermediate', 'Advanced'] as CoachLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => updateCoachConfig({ level: lvl })}
                        className={`min-h-[38px] rounded-full px-4 text-xs font-medium transition-colors ${
                          config.level === lvl
                            ? 'bg-[#8C0E75] text-white'
                            : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#927D8E]">
                    Recovery Status Today
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(['Fresh', 'Moderate', 'Fatigued'] as CoachRecoveryStatus[]).map((rec) => (
                      <button
                        key={rec}
                        type="button"
                        onClick={() => updateCoachConfig({ recoveryStatus: rec })}
                        className={`min-h-[38px] rounded-full px-4 text-xs font-medium transition-colors ${
                          config.recoveryStatus === rec
                            ? rec === 'Fatigued'
                              ? 'bg-[#D81B73] text-white'
                              : 'bg-[#8C0E75] text-white'
                            : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        {rec}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-[#927D8E]">
                  Available Equipment (plan adapts automatically)
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_COACH_EQUIPMENT.map((item) => {
                    const active = config.equipment.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleEquipment(item)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#FCE4EE] text-[#2E232D] ring-1 ring-[#D81B73]/40'
                            : 'bg-[#FFF4F8] text-[#927D8E] hover:bg-[#FCE4EE]/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-[#D81B73]" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-[#927D8E]">
                  Primary Goals
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_COACH_GOALS.map((goal) => {
                    const active = config.goals.includes(goal);
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => toggleGoal(goal)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#FCE4EE] text-[#2E232D] ring-1 ring-[#8C0E75]/35'
                            : 'bg-[#FFF4F8] text-[#927D8E] hover:bg-[#FCE4EE]/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-[#8C0E75]" />}
                        <span>{goal}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Push-Up Progression Ladder */}
      <div className="herfit-card-soft p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#D81B73]" />
            <h3 className="text-sm font-semibold text-[#2E232D]">
              Progressive Push-Up Ladder
            </h3>
          </div>
          <span className="text-xs text-[#6E5B6B]">
            Prescribed now:{' '}
            <strong className="text-[#8C0E75]">
              {PUSHUP_LADDER[activePushUpIdx].name}
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {PUSHUP_LADDER.map((step, i) => {
            const isCurrent = i === activePushUpIdx;
            const isMastered = i < activePushUpIdx;
            return (
              <div
                key={step.name}
                className={`rounded-2xl p-3 text-left transition-colors ${
                  isCurrent
                    ? 'bg-[#8C0E75] text-white shadow-sm'
                    : isMastered
                      ? 'bg-[#FCE4EE] text-[#2E232D]'
                      : 'bg-[#FFF4F8] text-[#6E5B6B]'
                }`}
              >
                <p
                  className={`text-[10px] font-mono-num uppercase tracking-wider ${
                    isCurrent ? 'text-white/75' : 'text-[#927D8E]'
                  }`}
                >
                  Step {i + 1} · {isCurrent ? 'Active' : isMastered ? 'Base' : 'Next'}
                </p>
                <p className="mt-1 text-xs font-semibold leading-snug">{step.name}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7-Day Split Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {weekPlan.days.map((d) => {
          const isSelected = d.shortDay === selectedDay.shortDay;
          const dDone = Boolean(completedDays[`w${config.currentWeek}_${d.day}`]);
          return (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDayShort(d.shortDay)}
              className={`rounded-2xl p-3.5 text-left transition-all border ${
                isSelected
                  ? 'bg-white border-[#D81B73] shadow-md ring-1 ring-[#D81B73]/30'
                  : 'bg-white/85 border-[#F2D8E4] hover:border-[#E88EAA]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-[#D81B73]' : 'text-[#2E232D]'
                  }`}
                >
                  {d.shortDay}
                </span>
                {d.is_rest_day ? (
                  <span className="text-[10px] font-medium text-[#8C0E75] bg-[#FCE4EE] px-1.5 py-0.5 rounded-full">
                    Rest
                  </span>
                ) : dDone ? (
                  <span className="h-5 w-5 rounded-full bg-[#D81B73] text-white inline-flex items-center justify-center">
                    <Check className="h-3 w-3" />
                  </span>
                ) : (
                  <span className="text-[10px] font-mono-num text-[#927D8E]">45m</span>
                )}
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-[#6E5B6B] line-clamp-2">
                {d.focus}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Day Full Breakdown */}
      <div className="herfit-card-soft p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#D81B73]">
              {selectedDay.day} · {selectedDay.is_rest_day ? 'Recovery Day' : '45-Minute Structured Session'}
            </p>
            <h3 className="font-display text-2xl font-medium text-[#2E232D] mt-0.5">
              {selectedDay.focus}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleStartSession}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
            >
              <Play className="h-4 w-4" />
              <span>
                {selectedDay.is_rest_day ? 'Start Gentle Flow' : 'Start 45-Min Session'}
              </span>
            </button>

            {selectedDay.is_rest_day ? (
              <button
                type="button"
                onClick={() => toggleRestDayLogged(todayKey)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  isTodayRestLogged
                    ? 'bg-[#8C0E75] text-white'
                    : 'bg-[#FCE4EE] text-[#2E232D] hover:bg-[#F8BBD0]'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>{isTodayRestLogged ? 'Recovery Logged' : 'Log Rest Day'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  toggleCoachDayComplete(
                    config.currentWeek,
                    selectedDay.day,
                    selectedDay.focus,
                    totalExercisesInDay,
                    totalSetsInDay
                  )
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  isDayDone
                    ? 'bg-[#8C0E75] text-white'
                    : 'bg-[#FCE4EE] text-[#2E232D] hover:bg-[#F8BBD0]'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>{isDayDone ? 'Completed' : 'Mark Day Done'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Exact 45-Min Split Bar */}
        {!selectedDay.is_rest_day && (
          <div className="space-y-2">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#FFF4F8]">
              <div className="bg-[#FFB2CA]" style={{ width: `${(5 / 45) * 100}%` }} title="Warm-up: 5 min" />
              <div className="bg-[#D81B73]" style={{ width: `${(20 / 45) * 100}%` }} title="Strength: 20 min" />
              <div className="bg-[#FF5E8E]" style={{ width: `${(15 / 45) * 100}%` }} title="Cardio: 15 min" />
              <div className="bg-[#8C0E75]" style={{ width: `${(5 / 45) * 100}%` }} title="Cooldown: 5 min" />
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-[#6E5B6B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFB2CA]" /> Warm-up 5m
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D81B73]" /> Strength 20m
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5E8E]" /> Cardio / Cycle 15m
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8C0E75]" /> Cooldown 5m
              </span>
              <span className="ml-auto font-mono-num font-medium text-[#2E232D]">
                Total: 45 min
              </span>
            </div>
          </div>
        )}

        {/* Overload & Recovery Safety Tip */}
        <div
          className={`rounded-2xl p-4 flex items-start gap-3 ${
            overloadTip.tone === 'recover'
              ? 'bg-[#FFF0F4] border border-[#D81B73]/30'
              : 'bg-[#FFF4F8] border border-[#F2D8E4]'
          }`}
        >
          {overloadTip.tone === 'recover' ? (
            <AlertCircle className="h-5 w-5 text-[#D81B73] shrink-0 mt-0.5" />
          ) : (
            <Sparkles className="h-5 w-5 text-[#8C0E75] shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-xs font-semibold text-[#2E232D]">{overloadTip.title}</p>
            <p className="mt-0.5 text-xs text-[#6E5B6B] leading-relaxed">
              {overloadTip.detail} Always stop any movement if you feel sharp joint pain.
            </p>
          </div>
        </div>

        {/* Workout Sections */}
        <div className="space-y-4">
          {selectedDay.sections.map((section) => (
            <div
              key={section.name}
              className="rounded-3xl bg-[#FFF8FB] border border-[#F2D8E4] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-lg font-medium text-[#2E232D]">
                  {section.name}
                </h4>
                <span className="rounded-full bg-[#FCE4EE] px-3 py-1 text-xs font-mono-num font-medium text-[#8C0E75]">
                  {section.duration} min
                </span>
              </div>

              <div className="space-y-2.5">
                {section.exercises.map((ex) => {
                  const isChecked = checkedIds.has(ex.id);
                  const isExpanded = expandedExId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      className={`rounded-2xl bg-white border transition-colors ${
                        isChecked ? 'border-[#D81B73]/40 bg-[#FFF4F8]/50' : 'border-[#F2D8E4]'
                      }`}
                    >
                      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              toggleCoachExercise(config.currentWeek, selectedDay.day, ex.id)
                            }
                            aria-label={`Mark ${ex.exercise_name} complete`}
                            className={`mt-0.5 h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#D81B73] border-[#D81B73] text-white'
                                : 'border-[#E88EAA] hover:bg-[#FCE4EE]'
                            }`}
                          >
                            {isChecked && <Check className="h-3.5 w-3.5" />}
                          </button>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p
                                className={`text-sm font-semibold ${
                                  isChecked ? 'line-through text-[#927D8E]' : 'text-[#2E232D]'
                                }`}
                              >
                                {ex.exercise_name}
                              </p>
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#FCE4EE] text-[#8C0E75]">
                                {ex.exercise_category}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5B6B]">
                              <span className="font-mono-num text-[#2E232D]">
                                {ex.sets} × {ex.repetitions}
                              </span>
                              <span>Rest: {ex.rest_duration}</span>
                              <span>{ex.exercise_duration_minutes} min</span>
                              <span className="inline-flex items-center gap-1">
                                <Dumbbell className="h-3 w-3 text-[#D81B73]" />
                                {ex.equipment_required.join(', ')}
                              </span>
                            </div>

                            <p className="text-[11px] text-[#927D8E]">
                              Targets: {ex.target_muscle_groups.join(', ')} · Level: {ex.difficulty_level}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewEx(ex)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#FCE4EE] px-3 py-1 text-xs font-medium text-[#8C0E75] hover:bg-[#F8BBD0] transition-colors"
                          >
                            <Play className="h-3 w-3" />
                            <span>3D Form</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedExId(isExpanded ? null : ex.id)}
                            aria-label="Toggle form guide"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#FFF4F8] px-3 py-1 text-xs font-medium text-[#6E5B6B] hover:bg-[#FCE4EE] transition-colors"
                          >
                            <span>Guide</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Expandable Technique, Mistakes & Modifications */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden border-t border-[#F2D8E4]"
                          >
                            <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#FFF8FB]/70 text-xs">
                              <div className="md:col-span-3">
                                <img
                                  src={ex.reference_image_url}
                                  alt={ex.exercise_name}
                                  className="w-full aspect-square object-cover rounded-2xl border border-[#F2D8E4] bg-white"
                                />
                              </div>
                              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="font-semibold text-[#2E232D] mb-1.5">
                                    Correct Technique
                                  </p>
                                  <ul className="space-y-1 text-[#6E5B6B] list-disc pl-4">
                                    {ex.technique_instructions.map((step, i) => (
                                      <li key={i}>{step}</li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="space-y-3">
                                  <div>
                                    <p className="font-semibold text-[#D81B73] mb-1">
                                      Common Mistakes
                                    </p>
                                    <ul className="space-y-1 text-[#6E5B6B] list-disc pl-4">
                                      {ex.common_mistakes.map((m, i) => (
                                        <li key={i}>{m}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div className="rounded-xl bg-white p-2.5 border border-[#F2D8E4]">
                                    <p className="font-semibold text-[#8C0E75] mb-0.5">
                                      Beginner Modification
                                    </p>
                                    <p className="text-[#6E5B6B]">{ex.beginner_modifications}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live 3D Form Preview Modal */}
      <AnimatePresence>
        {previewEx && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewEx(null)}
              className="absolute inset-0 bg-[#2E232D]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-lg rounded-[28px] bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#D81B73]">
                    {previewEx.exercise_category} · {previewEx.difficulty_level}
                  </p>
                  <h3 className="font-display text-xl font-medium text-[#2E232D]">
                    {previewEx.exercise_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewEx(null)}
                  aria-label="Close 3D preview"
                  className="h-9 w-9 rounded-full bg-[#FFF4F8] text-[#6E5B6B] flex items-center justify-center hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="w-full aspect-square max-h-[340px]">
                <ThreeExerciseCanvas
                  poseId={previewEx.poseId}
                  isPlaying={true}
                  cycleSec={2.4}
                />
              </div>

              <p className="text-xs text-[#6E5B6B]">
                <strong className="text-[#2E232D]">Prescribed:</strong> {previewEx.sets} ×{' '}
                {previewEx.repetitions} · Rest {previewEx.rest_duration} ·{' '}
                {previewEx.beginner_modifications}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Valid Structured JSON Modal */}
      <AnimatePresence>
        {jsonModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setJsonModalOpen(false)}
              className="absolute inset-0 bg-[#2E232D]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-3xl max-h-[85dvh] flex flex-col rounded-[28px] bg-white shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-[#F2D8E4] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-medium text-[#2E232D]">
                    Week {config.currentWeek} Workout JSON (45 Min/Day)
                  </h3>
                  <p className="text-xs text-[#6E5B6B]">
                    Structured data ready for backup, sharing, or external import.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#FCE4EE] px-3.5 text-xs font-medium text-[#8C0E75] hover:bg-[#F8BBD0]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#D81B73] px-3.5 text-xs font-medium text-white hover:bg-[#B91562]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonModalOpen(false)}
                    aria-label="Close JSON viewer"
                    className="h-9 w-9 rounded-full bg-[#FFF4F8] text-[#6E5B6B] flex items-center justify-center hover:bg-[#FCE4EE]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <pre className="flex-1 overflow-auto p-5 bg-[#2E232D] text-[#FCE4EE] text-xs font-mono-num leading-relaxed">
                {jsonOutput}
              </pre>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
