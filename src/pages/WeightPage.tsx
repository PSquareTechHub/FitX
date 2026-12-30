import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHerfit } from '../context/HerfitContext';
import { addDays, formatMonthDayYear, formatShortDate, toLocalDateKey } from '../lib/dates';

type RangeKey = '7d' | '30d' | '90d' | '1y';

const RANGE_OPTIONS: { key: RangeKey; label: string; days: number }[] = [
  { key: '7d', label: '7 Days', days: 7 },
  { key: '30d', label: '30 Days', days: 30 },
  { key: '90d', label: '90 Days', days: 90 },
  { key: '1y', label: '1 Year', days: 365 },
];

export const WeightPage: React.FC = () => {
  const { store, addWeightEntry, deleteWeightEntry, updateProfile } = useHerfit();
  const [range, setRange] = useState<RangeKey>('30d');
  const [weightInput, setWeightInput] = useState('');
  const [dateInput, setDateInput] = useState(() => toLocalDateKey());
  const [noteInput, setNoteInput] = useState('');
  const [targetInput, setTargetInput] = useState(
    store.profile.targetWeightKg ? String(store.profile.targetWeightKg) : ''
  );

  const sortedAll = useMemo(
    () => [...store.weightEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [store.weightEntries]
  );

  const rangeDays = RANGE_OPTIONS.find((r) => r.key === range)?.days ?? 30;
  const cutoffDate = addDays(toLocalDateKey(), -(rangeDays - 1));

  const chartData = useMemo(() => {
    return sortedAll
      .filter((entry) => entry.date >= cutoffDate)
      .map((entry) => ({
        date: entry.date,
        label: formatShortDate(entry.date),
        weightKg: entry.weightKg,
      }));
  }, [sortedAll, cutoffDate]);

  const stats = useMemo(() => {
    if (sortedAll.length === 0) return null;
    const latest = sortedAll[sortedAll.length - 1];
    const first = chartData.length > 0 ? chartData[0] : sortedAll[0];
    const delta = latest.weightKg - first.weightKg;
    const avg =
      chartData.length > 0
        ? chartData.reduce((acc, item) => acc + item.weightKg, 0) / chartData.length
        : latest.weightKg;
    return {
      latest: latest.weightKg,
      latestDate: latest.date,
      delta,
      avg,
      count: sortedAll.length,
    };
  }, [sortedAll, chartData]);

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!Number.isFinite(num) || num <= 0 || num > 400) return;
    addWeightEntry(num, dateInput || toLocalDateKey(), noteInput);
    setWeightInput('');
    setNoteInput('');
  };

  const handleSaveTarget = () => {
    const trimmed = targetInput.trim();
    if (!trimmed) {
      updateProfile({ targetWeightKg: null });
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num) && num > 0 && num <= 400) {
      updateProfile({ targetWeightKg: Math.round(num * 10) / 10 });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
          Daily Weight Tracker
        </h1>
        <p className="mt-1.5 text-sm text-[#6E5B6B]">
          Record your weight in kilograms and explore real trends across 7 days, 30 days, 90 days, or a full year.
        </p>
      </div>

      {/* Record Weight Form & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleLogWeight} className="lg:col-span-5 herfit-card p-6 space-y-4">
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Log Weigh-In
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#6E5B6B]">Weight (kg)</span>
              <input
                required
                type="number"
                step="0.1"
                min="20"
                max="350"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="e.g., 58.4"
                className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#6E5B6B]">Date</span>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#6E5B6B]">Optional note</span>
            <input
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Morning weigh-in, felt rested..."
              className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
            />
          </label>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-full bg-[#D81B73] text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
          >
            Save Weight Entry
          </button>

          <div className="pt-4 border-t border-[#F2D8E4] flex items-end gap-2">
            <label className="flex-1 block">
              <span className="text-xs font-medium text-[#6E5B6B]">Target weight (kg)</span>
              <input
                type="number"
                step="0.1"
                min="20"
                max="350"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full min-h-[42px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
              />
            </label>
            <button
              type="button"
              onClick={handleSaveTarget}
              className="min-h-[42px] rounded-full bg-[#FCE4EE] px-4 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0] whitespace-nowrap"
            >
              Set Goal
            </button>
          </div>
        </form>

        {/* Stats + Chart */}
        <div className="lg:col-span-7 herfit-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#2E232D]">
                Weight Trend
              </h2>
              <p className="text-xs text-[#927D8E] mt-0.5 tabular-nums">
                {stats
                  ? `${stats.count} total recorded entries`
                  : 'Waiting for your first entry'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF4F8] p-1">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRange(opt.key)}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    range === opt.key
                      ? 'bg-[#D81B73] text-white'
                      : 'text-[#6E5B6B] hover:text-[#2E232D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {stats && (
            <div className="grid grid-cols-3 gap-3 border-b border-[#F2D8E4] pb-4">
              <div>
                <p className="text-[11px] text-[#927D8E]">Latest</p>
                <p className="font-mono-num text-xl font-medium text-[#2E232D]">
                  {stats.latest.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#927D8E]">Range Average</p>
                <p className="font-mono-num text-xl font-medium text-[#2E232D]">
                  {stats.avg.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#927D8E]">Range Change</p>
                <p className="font-mono-num text-xl font-medium text-[#D81B73]">
                  {stats.delta > 0 ? '+' : ''}
                  {stats.delta.toFixed(1)} kg
                </p>
              </div>
            </div>
          )}

          {chartData.length >= 2 ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF5E8E" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#FCE4EE" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F2D8E4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#927D8E' }}
                  />
                  <YAxis
                    domain={['dataMin - 1', 'dataMax + 1']}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                    tick={{ fontSize: 11, fill: '#927D8E' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#F2D8E4',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => [`${Number(val).toFixed(1)} kg`, 'Weight']}
                  />
                  {store.profile.targetWeightKg && (
                    <ReferenceLine
                      y={store.profile.targetWeightKg}
                      stroke="#8C0E75"
                      strokeDasharray="4 4"
                      label={{
                        value: `Goal ${store.profile.targetWeightKg} kg`,
                        position: 'insideTopRight',
                        fill: '#8C0E75',
                        fontSize: 11,
                      }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="weightKg"
                    stroke="#D81B73"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#D81B73', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: '#FF5E8E' }}
                    fill="url(#weightAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FFF4F8] py-14 px-6 text-center">
              <p className="font-display text-lg text-[#2E232D]">
                {chartData.length === 1
                  ? 'One more entry unlocks your chart'
                  : 'No entries in this timeframe yet'}
              </p>
              <p className="mt-1.5 text-xs text-[#6E5B6B]">
                HERFIT only plots real measurements you save—never placeholder numbers.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="herfit-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F2D8E4]">
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Weight History
          </h2>
        </div>
        {sortedAll.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#6E5B6B]">
            Your saved weigh-ins will appear here in chronological order.
          </p>
        ) : (
          <div className="divide-y divide-[#F2D8E4]">
            {[...sortedAll].reverse().map((entry) => (
              <div
                key={entry.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FFF4F8]/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#2E232D] tabular-nums">
                    {formatMonthDayYear(entry.date)}
                  </p>
                  {entry.note && (
                    <p className="text-xs text-[#6E5B6B] truncate">{entry.note}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-base font-medium text-[#2E232D]">
                    {entry.weightKg.toFixed(1)} kg
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteWeightEntry(entry.id)}
                    aria-label="Delete weight entry"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
