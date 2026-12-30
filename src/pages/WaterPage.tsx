import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHerfit } from '../context/HerfitContext';
import { formatShortDate, getLastNDates, toLocalDateKey } from '../lib/dates';
import { ProgressRing } from '../components/ui/ProgressRing';

const QUICK_AMOUNTS = [150, 250, 350, 500, 750];

export const WaterPage: React.FC = () => {
  const { store, selectedDate, setSelectedDate, addWaterEntry, deleteWaterEntry, updateProfile } =
    useHerfit();
  const [customMl, setCustomMl] = useState('');
  const [goalDraft, setGoalDraft] = useState(String(store.profile.dailyWaterGoalMl));

  const dayEntries = useMemo(
    () =>
      store.waterEntries
        .filter((w) => w.date === selectedDate)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [store.waterEntries, selectedDate]
  );

  const dayTotal = useMemo(
    () => dayEntries.reduce((acc, w) => acc + w.amountMl, 0),
    [dayEntries]
  );

  const goalMl = store.profile.dailyWaterGoalMl || 2250;
  const pct = Math.round((dayTotal / goalMl) * 100);

  const historySeries = useMemo(() => {
    const dates = getLastNDates(14, selectedDate);
    return dates.map((d) => ({
      label: formatShortDate(d),
      ml: store.waterEntries
        .filter((w) => w.date === d)
        .reduce((acc, item) => acc + item.amountMl, 0),
    }));
  }, [store.waterEntries, selectedDate]);

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customMl);
    if (!Number.isFinite(val) || val <= 0 || val > 5000) return;
    addWaterEntry(val, selectedDate);
    setCustomMl('');
  };

  const handleGoalSave = () => {
    const val = Number(goalDraft);
    if (Number.isFinite(val) && val >= 250 && val <= 10000) {
      updateProfile({ dailyWaterGoalMl: Math.round(val) });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
            Water Tracker
          </h1>
          <p className="mt-1.5 text-sm text-[#6E5B6B]">
            Gentle one-tap hydration logging with daily history saved right on your device.
          </p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value || toLocalDateKey())}
          className="min-h-[44px] rounded-full bg-white px-4 text-sm font-mono-num text-[#2E232D] shadow-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60 self-start sm:self-auto"
        />
      </div>

      {/* Hero Hydration Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 herfit-card p-6 sm:p-7 flex flex-col items-center justify-between gap-6 text-center">
          <ProgressRing value={pct} size={172} strokeWidth={14} color="#FF5E8E">
            <Droplets className="h-5 w-5 text-[#D81B73] mb-1" />
            <span className="font-mono-num text-3xl font-medium text-[#2E232D]">
              {dayTotal}
            </span>
            <span className="text-xs text-[#927D8E]">of {goalMl} ml</span>
          </ProgressRing>

          <div>
            <p className="font-display text-xl font-medium text-[#2E232D]">
              {dayTotal >= goalMl
                ? 'Daily hydration goal reached'
                : `${goalMl - dayTotal} ml left for today`}
            </p>
            <p className="mt-1 text-xs text-[#6E5B6B] tabular-nums">
              {Math.round(dayTotal / 250)} standard glasses (250 ml)
            </p>
          </div>

          <div className="w-full flex flex-wrap justify-center gap-2">
            {QUICK_AMOUNTS.map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => addWaterEntry(ml, selectedDate)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-[#FCE4EE] px-4 text-sm font-mono-num font-medium text-[#2E232D] hover:bg-[#F8BBD0] transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#D81B73]" />
                <span>{ml}ml</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomAdd} className="w-full flex gap-2">
            <input
              type="number"
              min={10}
              max={5000}
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              placeholder="Custom ml"
              className="flex-1 min-h-[44px] rounded-full bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-full bg-[#D81B73] px-5 text-sm font-medium text-white hover:bg-[#B91562]"
            >
              Add
            </button>
          </form>
        </div>

        {/* 14-day Chart & Goal Editor */}
        <div className="lg:col-span-7 herfit-card p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#2E232D]">
                14-Day Hydration History
              </h2>
              <p className="text-xs text-[#927D8E] mt-0.5">
                Daily totals calculated from your saved logs
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={250}
                max={10000}
                step={50}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                aria-label="Daily hydration goal in ml"
                className="w-24 min-h-[38px] rounded-full bg-[#FFF4F8] px-3 text-xs font-mono-num text-[#2E232D] outline-none"
              />
              <button
                type="button"
                onClick={handleGoalSave}
                className="min-h-[38px] rounded-full bg-[#FCE4EE] px-3.5 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0] whitespace-nowrap"
              >
                Save Goal
              </button>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={historySeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2D8E4" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#927D8E' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tick={{ fontSize: 11, fill: '#927D8E' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#F2D8E4',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [`${val} ml`, 'Water']}
                />
                <ReferenceLine y={goalMl} stroke="#8C0E75" strokeDasharray="4 4" />
                <Bar dataKey="ml" fill="#FF5E8E" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Selected Day Log */}
      <div className="herfit-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F2D8E4] flex items-center justify-between">
          <h2 className="font-display text-xl font-medium text-[#2E232D]">
            Entries for {formatShortDate(selectedDate)}
          </h2>
          <span className="font-mono-num text-xs text-[#927D8E]">
            {dayEntries.length} logs
          </span>
        </div>
        {dayEntries.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#6E5B6B]">
            Tap any quick-add button above to record your first sip of the day.
          </p>
        ) : (
          <div className="divide-y divide-[#F2D8E4]">
            {dayEntries.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-6 py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono-num text-sm font-medium text-[#2E232D]">
                    +{item.amountMl} ml
                  </p>
                  <p className="text-xs text-[#927D8E]">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteWaterEntry(item.id)}
                  aria-label="Remove water entry"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
