import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, X } from 'lucide-react';
import { useHerfit } from '../context/HerfitContext';
import { MealCategory } from '../types/herfit';
import { formatShortDate, toLocalDateKey } from '../lib/dates';
import { ProgressRing } from '../components/ui/ProgressRing';

const MEAL_CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export const FoodPage: React.FC = () => {
  const { store, selectedDate, setSelectedDate, addFoodEntry, deleteFoodEntry } =
    useHerfit();
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<MealCategory>('Breakfast');
  const [servingSize, setServingSize] = useState('1 serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const dayEntries = useMemo(
    () => store.foodEntries.filter((f) => f.date === selectedDate),
    [store.foodEntries, selectedDate]
  );

  const totals = useMemo(
    () =>
      dayEntries.reduce(
        (acc, item) => ({
          calories: acc.calories + item.calories,
          protein: acc.protein + item.protein,
          carbs: acc.carbs + item.carbs,
          fat: acc.fat + item.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [dayEntries]
  );

  const openAddForCategory = (cat: MealCategory) => {
    setCategory(cat);
    setModalOpen(true);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addFoodEntry({
      name: name.trim(),
      category,
      servingSize: servingSize.trim() || '1 serving',
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fat: Math.max(0, Number(fat) || 0),
      date: selectedDate,
    });
    setName('');
    setServingSize('1 serving');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setModalOpen(false);
  };

  const caloriePct =
    store.profile.dailyCalorieGoal > 0
      ? Math.round((totals.calories / store.profile.dailyCalorieGoal) * 100)
      : 0;

  const macros = [
    { label: 'Protein', value: totals.protein, goal: store.profile.dailyProteinGoal, color: '#D81B73' },
    { label: 'Carbs', value: totals.carbs, goal: store.profile.dailyCarbsGoal, color: '#FF5E8E' },
    { label: 'Fat', value: totals.fat, goal: store.profile.dailyFatGoal, color: '#8C0E75' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
            Food &amp; Calorie Tracker
          </h1>
          <p className="mt-1.5 text-sm text-[#6E5B6B]">
            Log meals manually and see your daily calories and macros calculated automatically.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || toLocalDateKey())}
            className="min-h-[44px] rounded-full bg-white px-4 text-sm font-mono-num text-[#2E232D] shadow-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Log Food</span>
          </button>
        </div>
      </div>

      {/* Summary Card with Editorial Photo */}
      <section className="herfit-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6">
            <ProgressRing value={caloriePct} size={136} strokeWidth={12} color="#FF5E8E">
              <span className="font-mono-num text-2xl font-medium text-[#2E232D]">
                {Math.round(totals.calories)}
              </span>
              <span className="text-[11px] text-[#927D8E]">
                of {store.profile.dailyCalorieGoal} kcal
              </span>
            </ProgressRing>

            <div className="flex-1 w-full space-y-4">
              <div>
                <p className="text-xs font-medium text-[#D81B73]">
                  {formatShortDate(selectedDate)}
                </p>
                <h2 className="font-display text-2xl font-medium text-[#2E232D]">
                  {store.profile.dailyCalorieGoal - totals.calories >= 0
                    ? `${Math.round(store.profile.dailyCalorieGoal - totals.calories)} kcal remaining`
                    : `${Math.round(totals.calories - store.profile.dailyCalorieGoal)} kcal above goal`}
                </h2>
              </div>

              <div className="space-y-3">
                {macros.map((m) => {
                  const pct = m.goal > 0 ? Math.min(100, Math.round((m.value / m.goal) * 100)) : 0;
                  return (
                    <div key={m.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[#2E232D]">{m.label}</span>
                        <span className="font-mono-num text-[#6E5B6B]">
                          {Math.round(m.value)}g / {m.goal}g
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#FCE4EE] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: m.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-4 relative bg-[#FCE4EE]">
            <img
              src="/src/assets/images/herfit_nutrition_bowl_1798654051453.jpg"
              alt="Fresh yogurt bowl with strawberries, raspberries, chia seeds, and rose petals"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        </div>
      </section>

      {/* Meal Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {MEAL_CATEGORIES.map((cat) => {
          const items = dayEntries.filter((f) => f.category === cat);
          const catCals = items.reduce((a, b) => a + b.calories, 0);
          return (
            <div key={cat} className="herfit-card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#F2D8E4] pb-3">
                <div>
                  <h3 className="font-display text-xl font-medium text-[#2E232D]">{cat}</h3>
                  <p className="font-mono-num text-xs text-[#927D8E]">{Math.round(catCals)} kcal</p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddForCategory(cat)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#FCE4EE] px-3.5 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#D81B73]" />
                  <span>Add</span>
                </button>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-[#927D8E] py-3">
                  Nothing logged for {cat.toLowerCase()} yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2D8E4]">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#2E232D] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#6E5B6B] tabular-nums">
                          {item.servingSize} · P {item.protein}g · C {item.carbs}g · F {item.fat}g
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-sm font-medium text-[#2E232D]">
                          {Math.round(item.calories)}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteFoodEntry(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#927D8E] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Food Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-[#2E232D]/35 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onSubmit={handleAdd}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-[#2E232D]">
                  Log Food Entry
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Food name</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Greek yogurt with berries"
                  className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Meal category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MealCategory)}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm outline-none"
                  >
                    {MEAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Serving size</span>
                  <input
                    value={servingSize}
                    onChange={(e) => setServingSize(e.target.value)}
                    placeholder="e.g., 1 bowl"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Calories (kcal)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step="1"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Protein (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Carbohydrates (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Fat (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] rounded-full px-5 text-sm font-medium text-[#6E5B6B] hover:bg-[#FFF4F8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full bg-[#D81B73] px-6 text-sm font-medium text-white hover:bg-[#B91562]"
                >
                  Save Entry
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
