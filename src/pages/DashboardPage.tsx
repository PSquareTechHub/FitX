import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  Plus,
  Search,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHerfit } from '../context/HerfitContext';
import {
  formatShortDate,
  getGreeting,
  getLastNDates,
  toLocalDateKey,
} from '../lib/dates';
import { GIRL_3D_ASSETS } from '../components/exercises/ExerciseAnimator';
import { generateCoachWeekPlan } from '../data/coachPlan';
import { Weekday } from '../types/herfit';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_MAP: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DashboardPage: React.FC = () => {
  const { store, coachState, setActiveRoute, addWaterEntry } = useHerfit();
  const today = toLocalDateKey();
  const todayObj = new Date();
  const todayCoachDay = useMemo(() => {
    const plan = generateCoachWeekPlan(coachState.config);
    const short = WEEKDAY_MAP[todayObj.getDay()] || 'Mon';
    return plan.days.find((d) => d.shortDay === short) || plan.days[0];
  }, [coachState.config, todayObj.getDay()]);
  const [calMonth, setCalMonth] = useState(todayObj.getMonth());
  const [calYear, setCalYear] = useState(todayObj.getFullYear());
  const [quickSearch, setQuickSearch] = useState('');

  // Totals derived strictly from real saved entries
  const totalWorkouts = store.completedWorkouts.length;
  const totalMinutes = useMemo(
    () => store.completedWorkouts.reduce((acc, w) => acc + w.durationMinutes, 0),
    [store.completedWorkouts]
  );
  const todayCalories = useMemo(
    () =>
      store.foodEntries
        .filter((f) => f.date === today)
        .reduce((acc, item) => acc + item.calories, 0),
    [store.foodEntries, today]
  );
  const todayWater = useMemo(
    () =>
      store.waterEntries
        .filter((w) => w.date === today)
        .reduce((acc, item) => acc + item.amountMl, 0),
    [store.waterEntries, today]
  );
  const latestWeight = useMemo(() => {
    if (store.weightEntries.length === 0) return null;
    const sorted = [...store.weightEntries].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1];
  }, [store.weightEntries]);

  const workoutDateSet = useMemo(
    () => new Set(store.completedWorkouts.map((w) => w.date)),
    [store.completedWorkouts]
  );

  // Build real monthly calendar grid (Monday start)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: { day: number | null; key: string }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ day: d, key: `${calYear}-${mStr}-${dStr}` });
    }
    return cells;
  }, [calMonth, calYear]);

  // Real 5-month activity consistency bar chart (strictly from saved workouts)
  const activitySeries = useMemo(() => {
    const goalPerMonth = Math.max(4, store.profile.weeklyWorkoutGoal * 4);
    const items = [];
    for (let offset = 4; offset >= 0; offset--) {
      const dt = new Date(todayObj.getFullYear(), todayObj.getMonth() - offset, 1);
      const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const count = store.completedWorkouts.filter((w) => w.date.startsWith(prefix)).length;
      const pct = Math.min(100, Math.round((count / goalPerMonth) * 100));
      items.push({
        label: dt.toLocaleDateString(undefined, { month: 'short' }),
        pct,
        count,
        isCurrent: offset === 0,
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.completedWorkouts, store.profile.weeklyWorkoutGoal]);

  // Real last-7-days calorie trend
  const calorieSeries = useMemo(() => {
    const dates = getLastNDates(7, today);
    return dates.map((d) => ({
      label: formatShortDate(d).split(' ')[1] || d.slice(8),
      fullDate: formatShortDate(d),
      calories: store.foodEntries
        .filter((f) => f.date === d)
        .reduce((acc, item) => acc + item.calories, 0),
    }));
  }, [store.foodEntries, today]);

  const recentMeals = useMemo(
    () =>
      [...store.foodEntries]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [store.foodEntries]
  );

  const upcomingPlans = store.workoutPlans.slice(0, 2);

  const shiftMonth = (delta: number) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
      {/* LEFT / CENTER MAIN DASHBOARD COLUMN */}
      <div className="xl:col-span-8 2xl:col-span-9 space-y-5 min-w-0">
        {/* Top Greeting & Search Row */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-tight text-[#2E232D]">
              Hello, {store.profile.displayName}!
            </h1>
            <p className="mt-0.5 text-sm text-[#6E5B6B]">
              {getGreeting()} — welcome to herfit. Every small effort adds up.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveRoute('exercises');
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="h-4 w-4 text-[#927D8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search workouts..."
                className="w-full sm:w-52 min-h-[42px] rounded-full bg-white pl-10 pr-4 text-sm text-[#2E232D] placeholder:text-[#927D8E] shadow-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/50"
              />
            </div>
            <button
              type="button"
              onClick={() => addWaterEntry(250, today)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-medium text-[#D81B73] shadow-sm hover:bg-[#FCE4EE] transition-colors whitespace-nowrap shrink-0"
              title="Quick add 250ml water"
            >
              <Droplets className="h-4 w-4 text-[#FF5E8E]" />
              <span className="tabular-nums">+250ml</span>
            </button>
          </form>
        </header>

        {/* ROW 1: Monthly Calendar + Activity Bar Chart */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Calendar Card */}
          <div className="lg:col-span-5 herfit-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-[#2E232D]">
                Calendar
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold text-[#2E232D] min-w-[92px] text-center">
                  {MONTH_NAMES[calMonth]} {calYear}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((wd) => (
                <span key={wd} className="text-[11px] font-semibold text-[#6E5B6B]">
                  {wd}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {calendarDays.map((cell) => {
                if (cell.day === null) {
                  return <span key={cell.key} className="h-8" />;
                }
                const isToday = cell.key === today;
                const hasWorkout = workoutDateSet.has(cell.key);
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setActiveRoute('workouts')}
                    className={`h-8 w-full rounded-xl text-xs font-medium tabular-nums transition-colors ${
                      isToday
                        ? 'bg-gradient-to-br from-[#FF5588] to-[#D81B73] text-white shadow-sm'
                        : hasWorkout
                          ? 'bg-[#FCE4EE] text-[#D81B73] font-semibold'
                          : 'text-[#2E232D] hover:bg-[#FFF0F6]'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Activity Bar Chart (Real Monthly Goal %) */}
          <div className="lg:col-span-7 herfit-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#2E232D]">
                  Activity
                </h2>
                <p className="text-[11px] text-[#927D8E]">
                  Monthly workout completion vs. your goal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('analytics')}
                className="rounded-full bg-[#FCE4EE] px-3 py-1 text-[11px] font-medium text-[#D81B73] hover:bg-[#F8BBD0] transition-colors"
              >
                Monthly
              </button>
            </div>

            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activitySeries} margin={{ top: 24, right: 8, left: 8, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#2E232D', fontWeight: 500 }}
                  />
                  <YAxis hide domain={[0, 110]} />
                  <Tooltip
                    cursor={{ fill: '#FFF0F6', radius: 12 }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#F2D8E4',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, _name: unknown, props: { payload?: { count?: number } }) => [
                      `${val}% (${props?.payload?.count ?? 0} workouts)`,
                      'Goal Progress',
                    ]}
                  />
                  <Bar dataKey="pct" radius={[14, 14, 14, 14]} maxBarSize={44} minPointSize={8}>
                    {activitySeries.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.isCurrent ? '#FF4F87' : '#EFE7EC'}
                      />
                    ))}
                    <LabelList
                      dataKey="pct"
                      position="top"
                      formatter={(v: unknown) => `${v}%`}
                      style={{ fontSize: 11, fontWeight: 600, fill: '#FF4F87' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* ROW 2: Calories Smooth Curve + Upcoming Workouts with 3D Girl */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Calories Intake Curve */}
          <div className="lg:col-span-6 herfit-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#2E232D]">
                  Calories Logged
                </h2>
                <p className="text-[11px] text-[#927D8E]">Last 7 days from saved meals</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('food')}
                className="rounded-full bg-[#FCE4EE] px-3 py-1 text-[11px] font-medium text-[#D81B73] hover:bg-[#F8BBD0]"
              >
                Daily
              </button>
            </div>

            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={calorieSeries} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pinkCurveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF5588" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#FCE4EE" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#927D8E' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#927D8E' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#F2D8E4',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => [`${val} kcal`, 'Calories']}
                  />
                  <Area
                    type="monotone"
                    dataKey="calories"
                    stroke="#FF4F87"
                    strokeWidth={3}
                    fill="url(#pinkCurveGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Upcoming Workouts featuring the 3D Pink Fitness Girl */}
          <div className="lg:col-span-6 herfit-card p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#2E232D]">
                Upcoming Workouts
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('workouts')}
                className="text-xs font-medium text-[#D81B73] hover:text-[#B91562]"
              >
                View all
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <button
                type="button"
                onClick={() => setActiveRoute('workouts')}
                className="relative overflow-hidden rounded-2xl p-4 text-left flex flex-col justify-between min-h-[168px] transition-transform hover:-translate-y-0.5 bg-gradient-to-br from-[#FDE7F0] to-[#F9D2E2]"
              >
                <div className="relative z-10 max-w-[68%]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D81B73]">
                    Today · 45m Coach
                  </p>
                  <p className="font-display text-base font-semibold leading-snug text-[#2E232D] mt-0.5">
                    {todayCoachDay.focus}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#6E5B6B]">
                    {todayCoachDay.is_rest_day
                      ? 'Active recovery day'
                      : '5m · 20m · 15m · 5m'}
                  </p>
                </div>
                <img
                  src={GIRL_3D_ASSETS.cardio}
                  alt=""
                  aria-hidden="true"
                  className="absolute -right-2 -bottom-1 h-[126px] w-[126px] object-contain mix-blend-multiply pointer-events-none"
                />
              </button>

              {(() => {
                const plan = upcomingPlans[0] || null;
                return (
                  <button
                    type="button"
                    onClick={() => setActiveRoute('workouts')}
                    className="relative overflow-hidden rounded-2xl p-4 text-left flex flex-col justify-between min-h-[168px] transition-transform hover:-translate-y-0.5 bg-gradient-to-br from-[#FFF4F8] to-[#F4E6F6]"
                  >
                    <div className="relative z-10 max-w-[65%]">
                      <p className="font-display text-base font-semibold leading-snug text-[#2E232D]">
                        {plan ? plan.name : 'Create Workout'}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[#6E5B6B]">
                        {plan
                          ? `${plan.estimatedMinutes} min · ${plan.exercises.length} moves`
                          : 'Tap to plan your week'}
                      </p>
                    </div>
                    <img
                      src={GIRL_3D_ASSETS.yoga}
                      alt=""
                      aria-hidden="true"
                      className="absolute -right-2 -bottom-1 h-[126px] w-[126px] object-contain mix-blend-multiply pointer-events-none"
                    />
                  </button>
                );
              })()}
            </div>
          </div>
        </section>

        {/* ROW 3: Logged Meals / Nutrition Strip */}
        <section className="herfit-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#2E232D]">
              Recent Meals
            </h2>
            <button
              type="button"
              onClick={() => setActiveRoute('food')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#FCE4EE] px-3.5 text-xs font-medium text-[#D81B73] hover:bg-[#F8BBD0]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Food</span>
            </button>
          </div>

          {recentMeals.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF4F8] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#6E5B6B]">
                No meals recorded yet today. Log breakfast, lunch, dinner, or a snack to see live calorie totals.
              </p>
              <button
                type="button"
                onClick={() => setActiveRoute('food')}
                className="herfit-btn-primary inline-flex min-h-[40px] items-center justify-center rounded-full px-5 text-xs font-medium whitespace-nowrap shrink-0"
              >
                Add First Meal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentMeals.map((meal) => (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => setActiveRoute('food')}
                  className="rounded-2xl bg-[#FFF4F8] p-3.5 text-left hover:bg-[#FCE4EE] transition-colors"
                >
                  <p className="text-sm font-semibold text-[#2E232D] truncate">
                    {meal.name}
                  </p>
                  <p className="text-[11px] text-[#927D8E] mt-0.5">
                    {meal.category} · {formatShortDate(meal.date)}
                  </p>
                  <p className="mt-2 font-mono-num text-xs text-[#D81B73] font-medium">
                    {Math.round(meal.calories)} kcal · P {meal.protein}g
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Quiet Motivational Footer Strip */}
        <div className="herfit-card-soft px-6 py-3 text-center">
          <p className="text-xs italic text-[#D81B73]">
            &ldquo;Success is the sum of small efforts repeated day in and day out.&rdquo;
          </p>
        </div>
      </div>

      {/* RIGHT SIGNATURE BRIGHT ROSE-PINK SUMMARY RAIL */}
      <aside className="xl:col-span-4 2xl:col-span-3 herfit-rail-pink p-5 sm:p-6 flex flex-col justify-between gap-5 text-white">
        {/* Crisp White Pill Stat Cards (real saved data) */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setActiveRoute('workouts')}
            className="w-full rounded-full bg-white px-5 py-3.5 flex items-center justify-between gap-3 shadow-sm hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-[#FF4F87]" />
              <span className="font-mono-num text-xl font-semibold text-[#2E232D]">
                {totalWorkouts}
              </span>
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-[#FF4F87]">
              WORKOUTS
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveRoute('food')}
            className="w-full rounded-full bg-white px-5 py-3.5 flex items-center justify-between gap-3 shadow-sm hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 text-[#FF4F87]" />
              <span className="font-mono-num text-xl font-semibold text-[#2E232D]">
                {Math.round(todayCalories)}
              </span>
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-[#FF4F87]">
              CALORIES
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveRoute('analytics')}
            className="w-full rounded-full bg-white px-5 py-3.5 flex items-center justify-between gap-3 shadow-sm hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-[#FF4F87]" />
              <span className="font-mono-num text-xl font-semibold text-[#2E232D]">
                {totalMinutes}
              </span>
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-[#FF4F87]">
              MINUTES
            </span>
          </button>
        </div>

        {/* 3D Pink Fitness Girl Hero Showcase */}
        <div className="relative flex-1 min-h-[260px] flex items-center justify-center">
          <div className="absolute inset-x-4 bottom-2 top-6 rounded-[28px] bg-white/95 shadow-lg overflow-hidden flex items-center justify-center">
            <img
              src={GIRL_3D_ASSETS.squatBottom}
              alt="3D fitness girl performing a barbell squat in pink activewear"
              className="w-[92%] h-[92%] object-contain"
            />
          </div>
        </div>

        {/* Translucent Profile Summary Card */}
        <div className="rounded-3xl bg-white/22 backdrop-blur-md border border-white/35 p-5 text-white">
          <p className="font-display text-xl font-medium text-center">
            {store.profile.displayName}
          </p>
          <p className="text-[11px] text-white/85 text-center mt-0.5 tracking-wide">
            CURRENT SNAPSHOT
          </p>
          <div className="mt-4 pt-3 border-t border-white/30 grid grid-cols-2 gap-3 text-center">
            <div>
              <p className="text-[11px] text-white/85">Weight</p>
              <p className="font-mono-num text-lg font-semibold">
                {latestWeight ? `${latestWeight.weightKg.toFixed(1)} kg` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/85">Water</p>
              <p className="font-mono-num text-lg font-semibold">
                {todayWater > 0 ? `${(todayWater / 1000).toFixed(1)} L` : '0 L'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
