import React, { useMemo, useState } from 'react';
import { Activity, Clock, Droplets, Flame, Moon } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHerfit } from '../context/HerfitContext';
import { formatShortDate, getLastNDates, toLocalDateKey } from '../lib/dates';
import { ProgressRing } from '../components/ui/ProgressRing';

type WindowDays = 7 | 14 | 30 | 90;

export const AnalyticsPage: React.FC = () => {
  const { store } = useHerfit();
  const [windowDays, setWindowDays] = useState<WindowDays>(30);
  const today = toLocalDateKey();

  const dates = useMemo(() => getLastNDates(windowDays, today), [windowDays, today]);

  const series = useMemo(() => {
    return dates.map((d) => ({
      date: d,
      label: formatShortDate(d),
      calories: store.foodEntries
        .filter((f) => f.date === d)
        .reduce((acc, item) => acc + item.calories, 0),
      waterMl: store.waterEntries
        .filter((w) => w.date === d)
        .reduce((acc, item) => acc + item.amountMl, 0),
      workoutMin: store.completedWorkouts
        .filter((w) => w.date === d)
        .reduce((acc, item) => acc + item.durationMinutes, 0),
      workouts: store.completedWorkouts.filter((w) => w.date === d).length,
    }));
  }, [dates, store.foodEntries, store.waterEntries, store.completedWorkouts]);

  const summary = useMemo(() => {
    const workoutCount = series.reduce((a, b) => a + b.workouts, 0);
    const totalMinutes = series.reduce((a, b) => a + b.workoutMin, 0);
    const calDays = series.filter((s) => s.calories > 0);
    const avgCalories =
      calDays.length > 0
        ? Math.round(calDays.reduce((a, b) => a + b.calories, 0) / calDays.length)
        : null;
    const waterDays = series.filter((s) => s.waterMl > 0);
    const avgWater =
      waterDays.length > 0
        ? Math.round(waterDays.reduce((a, b) => a + b.waterMl, 0) / waterDays.length)
        : null;
    const goalTarget = Math.max(1, Math.round((store.profile.weeklyWorkoutGoal * windowDays) / 7));
    const goalPct = Math.min(100, Math.round((workoutCount / goalTarget) * 100));

    const waterGoalPct =
      avgWater !== null && store.profile.dailyWaterGoalMl > 0
        ? Math.min(100, Math.round((avgWater / store.profile.dailyWaterGoalMl) * 100))
        : 0;

    return {
      workoutCount,
      totalMinutes,
      avgCalories,
      avgWater,
      goalTarget,
      goalPct,
      waterGoalPct,
    };
  }, [series, store.profile.weeklyWorkoutGoal, store.profile.dailyWaterGoalMl, windowDays]);

  const weightSeries = useMemo(() => {
    const cutoff = dates[0];
    return [...store.weightEntries]
      .filter((w) => w.date >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((w) => ({
        label: formatShortDate(w.date),
        weightKg: w.weightKg,
      }));
  }, [dates, store.weightEntries]);

  const activityTimeline = useMemo(() => {
    type Item = { id: string; date: string; sortKey: string; kind: string; text: string };
    const items: Item[] = [
      ...store.completedWorkouts.map((w) => ({
        id: w.id,
        date: w.date,
        sortKey: w.completedAt,
        kind: 'Workout',
        text: `${w.planName} · ${w.durationMinutes} min · ${w.totalSets} sets`,
      })),
      ...store.weightEntries.map((w) => ({
        id: w.id,
        date: w.date,
        sortKey: w.createdAt,
        kind: 'Weight',
        text: `${w.weightKg.toFixed(1)} kg${w.note ? ` · ${w.note}` : ''}`,
      })),
      ...store.journalEntries.map((j) => ({
        id: j.id,
        date: j.date,
        sortKey: j.createdAt,
        kind: 'Journal',
        text: `${j.title} · ${j.mood}`,
      })),
    ];
    return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 12);
  }, [store.completedWorkouts, store.weightEntries, store.journalEntries]);

  const formatMinutesClock = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  return (
    <div className="space-y-6">
      {/* Header matching attached berry-magenta analytics theme */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#2E232D]">
            Overall workout stats
          </h1>
          <p className="mt-1 text-sm text-[#6E5B6B]">
            Real analytics calculated exclusively from your saved local records.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-white p-1.5 shadow-sm self-start sm:self-auto">
          {([7, 14, 30, 90] as WindowDays[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setWindowDays(d)}
              className={`min-h-[36px] rounded-full px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                windowDays === d
                  ? 'bg-[#8C0E75] text-white shadow-sm'
                  : 'text-[#6E5B6B] hover:text-[#2E232D] hover:bg-[#FCE4EE]/60'
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {/* HERO ROW: Smooth Berry Area Chart + 2x2 Magenta/Blush Metric Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 herfit-card-blush p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#2E232D]">
                Calorie intake trend
              </h2>
              <p className="text-xs text-[#6E5B6B] mt-0.5">
                Last {windowDays} days from saved food logs
              </p>
            </div>
            <span className="font-mono-num text-xl font-semibold text-[#8C0E75]">
              {summary.avgCalories !== null ? `${summary.avgCalories} kcal/d` : '—'}
            </span>
          </div>

          <div className="mt-5 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="berryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B4127A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#F7EAF3" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EED8E9" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#6E5B6B' }} />
                <YAxis axisLine={false} tickLine={false} width={40} tick={{ fontSize: 10, fill: '#6E5B6B' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#F2D8E4', borderRadius: 14, fontSize: 12 }}
                  formatter={(v: unknown) => [`${v} kcal`, 'Calories']}
                />
                <Area type="monotone" dataKey="calories" stroke="#8C0E75" strokeWidth={2.5} fill="url(#berryAreaGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2x2 Signature Cards */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="herfit-card-berry p-5 text-white flex flex-col justify-between min-h-[146px]">
            <div className="flex items-center justify-between">
              <Activity className="h-6 w-6 text-white" />
              <span className="text-[11px] font-medium text-white/85">Goal</span>
            </div>
            <div>
              <p className="font-mono-num text-3xl font-semibold">
                {summary.goalPct}%
              </p>
              <p className="text-[11px] tracking-wider uppercase text-white/85 mt-0.5">
                {summary.workoutCount} Workouts
              </p>
            </div>
          </div>

          <div className="herfit-card-blush p-5 flex flex-col justify-between min-h-[146px]">
            <Droplets className="h-6 w-6 text-[#8C0E75]" />
            <div>
              <p className="font-mono-num text-3xl font-semibold text-[#2E232D]">
                {summary.avgWater !== null ? `${summary.avgWater}` : '—'}
              </p>
              <p className="text-[11px] tracking-wider uppercase text-[#6E5B6B] mt-0.5">
                Avg ml Water
              </p>
            </div>
          </div>

          <div className="herfit-card-blush p-5 flex flex-col justify-between min-h-[146px]">
            <Flame className="h-6 w-6 text-[#D81B73]" />
            <div>
              <p className="font-mono-num text-3xl font-semibold text-[#2E232D]">
                {summary.avgCalories !== null ? `${summary.avgCalories}` : '—'}
              </p>
              <p className="text-[11px] tracking-wider uppercase text-[#6E5B6B] mt-0.5">
                Avg kcal / Day
              </p>
            </div>
          </div>

          <div className="herfit-card-blush p-5 flex flex-col justify-between min-h-[146px]">
            <Clock className="h-6 w-6 text-[#8C0E75]" />
            <div>
              <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#2E232D]">
                {formatMinutesClock(summary.totalMinutes)}
              </p>
              <p className="text-[11px] tracking-wider uppercase text-[#6E5B6B] mt-0.5">
                Active Time
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* GOAL RINGS ROW (matching attached Monthly Goal & Favourite Activity cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="herfit-card-blush p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#2E232D]">
              Movement Goal
            </h2>
            <p className="text-sm text-[#6E5B6B] mt-1 tabular-nums">
              {summary.workoutCount} of {summary.goalTarget} workouts in {windowDays} days
            </p>
          </div>
          <ProgressRing value={summary.goalPct} size={96} strokeWidth={10} color="#8C0E75" trackColor="#EED8E9">
            <span className="font-mono-num text-lg font-semibold text-[#2E232D]">
              {summary.goalPct}%
            </span>
          </ProgressRing>
        </div>

        <div className="herfit-card-blush p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#2E232D]">
              Hydration Goal
            </h2>
            <p className="text-sm text-[#6E5B6B] mt-1 tabular-nums">
              {summary.avgWater !== null
                ? `${summary.avgWater} ml avg vs ${store.profile.dailyWaterGoalMl} ml goal`
                : 'Log water to track consistency'}
            </p>
          </div>
          <ProgressRing value={summary.waterGoalPct} size={96} strokeWidth={10} color="#FF4F87" trackColor="#EED8E9">
            <Moon className="h-5 w-5 text-[#8C0E75]" />
          </ProgressRing>
        </div>
      </div>

      {/* Additional Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="herfit-card p-6">
          <h2 className="font-display text-xl font-semibold text-[#2E232D]">
            Workout Consistency
          </h2>
          <p className="text-xs text-[#927D8E] mt-0.5">Active minutes per day</p>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2D8E4" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#927D8E' }} />
                <YAxis axisLine={false} tickLine={false} width={34} tick={{ fontSize: 10, fill: '#927D8E' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#F2D8E4', borderRadius: 14, fontSize: 12 }}
                  formatter={(v: unknown) => [`${v} min`, 'Movement']}
                />
                <Bar dataKey="workoutMin" fill="#FF4F87" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="herfit-card p-6">
          <h2 className="font-display text-xl font-semibold text-[#2E232D]">
            Weight Trajectory
          </h2>
          <p className="text-xs text-[#927D8E] mt-0.5">Last {windowDays} days</p>
          {weightSeries.length >= 2 ? (
            <div className="mt-4 h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weightSeries}>
                  <defs>
                    <linearGradient id="wtBerryGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D81B73" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#FCE4EE" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F2D8E4" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#927D8E' }} />
                  <YAxis domain={['dataMin - 0.8', 'dataMax + 0.8']} axisLine={false} tickLine={false} width={40} tick={{ fontSize: 10, fill: '#927D8E' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderColor: '#F2D8E4', borderRadius: 14, fontSize: 12 }}
                    formatter={(v: unknown) => [`${Number(v).toFixed(1)} kg`, 'Weight']}
                  />
                  <Area type="monotone" dataKey="weightKg" stroke="#D81B73" strokeWidth={2.5} fill="url(#wtBerryGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 h-[220px] rounded-2xl bg-[#FFF4F8] flex items-center justify-center p-6 text-center">
              <p className="text-sm text-[#6E5B6B]">
                Add at least two weigh-ins within this window to visualize your trend.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="herfit-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F2D8E4]">
          <h2 className="font-display text-xl font-semibold text-[#2E232D]">
            Activity History
          </h2>
        </div>
        {activityTimeline.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#6E5B6B]">
            Complete a workout, record a weigh-in, or save a journal reflection to build your timeline.
          </p>
        ) : (
          <div className="divide-y divide-[#F2D8E4]">
            {activityTimeline.map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-semibold text-[#D81B73] shrink-0 w-16">
                    {item.kind}
                  </span>
                  <span className="text-sm text-[#2E232D] truncate">{item.text}</span>
                </div>
                <span className="font-mono-num text-xs text-[#927D8E] shrink-0">
                  {formatShortDate(item.date)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
