import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Edit3, Image as ImageIcon, Plus, Search, Trash2, X } from 'lucide-react';
import { useHerfit } from '../context/HerfitContext';
import { JournalEntry, JournalMood } from '../types/herfit';
import { createId, formatMonthDayYear, toLocalDateKey } from '../lib/dates';
import { deleteMediaAsset, getMediaAsset, saveMediaAsset } from '../lib/indexedDb';

const MOODS: JournalMood[] = [
  'Energized',
  'Calm',
  'Proud',
  'Tired',
  'Stressed',
  'Grateful',
];

const JournalPhotoPreview: React.FC<{ assetId?: string }> = ({ assetId }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!assetId) {
      setUrl(null);
      return;
    }
    getMediaAsset(assetId).then((asset) => {
      if (active) setUrl(asset?.dataUrl || null);
    });
    return () => {
      active = false;
    };
  }, [assetId]);

  if (!url) return null;
  return (
    <img
      src={url}
      alt="Journal attachment"
      className="mt-3 max-h-48 w-full rounded-2xl object-cover"
    />
  );
};

export const JournalPage: React.FC = () => {
  const { store, saveJournalEntry, deleteJournalEntry } = useHerfit();
  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<'All' | JournalMood>('All');
  const [editorOpen, setEditorOpen] = useState(false);

  // Form state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => toLocalDateKey());
  const [mood, setMood] = useState<JournalMood>('Calm');
  const [energyLevel, setEnergyLevel] = useState(4);
  const [sleepHours, setSleepHours] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [body, setBody] = useState('');
  const [photoAssetId, setPhotoAssetId] = useState<string | undefined>(undefined);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...store.journalEntries]
      .filter((entry) => {
        const moodOk = moodFilter === 'All' || entry.mood === moodFilter;
        const qOk =
          !q ||
          entry.title.toLowerCase().includes(q) ||
          entry.body.toLowerCase().includes(q) ||
          (entry.gratitude || '').toLowerCase().includes(q);
        return moodOk && qOk;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [store.journalEntries, query, moodFilter]);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle('');
    setDate(toLocalDateKey());
    setMood('Calm');
    setEnergyLevel(4);
    setSleepHours('');
    setGratitude('');
    setBody('');
    setPhotoAssetId(undefined);
    setPhotoPreviewUrl(null);
    setEditorOpen(true);
  };

  const openEdit = async (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setDate(entry.date);
    setMood(entry.mood);
    setEnergyLevel(entry.energyLevel);
    setSleepHours(entry.sleepHours ? String(entry.sleepHours) : '');
    setGratitude(entry.gratitude || '');
    setBody(entry.body);
    setPhotoAssetId(entry.photoAssetId);
    if (entry.photoAssetId) {
      const asset = await getMediaAsset(entry.photoAssetId);
      setPhotoPreviewUrl(asset?.dataUrl || null);
    } else {
      setPhotoPreviewUrl(null);
    }
    setEditorOpen(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const id = createId('photo');
      const ok = await saveMediaAsset({
        id,
        dataUrl,
        mimeType: file.type,
        createdAt: new Date().toISOString(),
      });
      if (ok) {
        if (photoAssetId) await deleteMediaAsset(photoAssetId);
        setPhotoAssetId(id);
        setPhotoPreviewUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    saveJournalEntry({
      id: editingId,
      title: title.trim() || 'Daily Reflection',
      date: date || toLocalDateKey(),
      mood,
      energyLevel,
      sleepHours: sleepHours ? Math.max(0, Math.min(24, Number(sleepHours))) : undefined,
      gratitude: gratitude.trim() || undefined,
      body: body.trim(),
      photoAssetId,
    });
    setEditorOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="herfit-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#2E232D]">
                Personal Wellness Journal
              </h1>
              <p className="mt-2 text-sm text-[#6E5B6B] max-w-lg leading-relaxed">
                A quiet, private space for your mood, energy, sleep notes, gratitude, and personal reflections.
                Optional photos are stored locally in IndexedDB.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#D81B73] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Write Entry</span>
              </button>
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-5 bg-[#FCE4EE]">
            <img
              src="/src/assets/images/herfit_journal_desk_1798654052691.jpg"
              alt="Open cream journal with rose-gold pen, hibiscus tea, blush silk ribbon, and garden rose"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="herfit-card-soft p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {(['All', ...MOODS] as ('All' | JournalMood)[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMoodFilter(m)}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                moodFilter === m
                  ? 'bg-[#D81B73] text-white'
                  : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="h-4 w-4 text-[#927D8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reflections..."
            className="w-full min-h-[42px] rounded-full bg-[#FFF4F8] pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
          />
        </div>
      </div>

      {/* Entries */}
      {filtered.length === 0 ? (
        <div className="herfit-card p-10 text-center">
          <p className="font-display text-2xl text-[#2E232D]">
            {store.journalEntries.length === 0
              ? 'Your journal is ready for its first page'
              : 'No reflections match this filter'}
          </p>
          <p className="mt-2 text-sm text-[#6E5B6B]">
            Capture how you feel after a workout, a restful night, or a calm morning walk.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((entry) => (
            <article key={entry.id} className="herfit-card p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#D81B73]">
                      {formatMonthDayYear(entry.date)} · {entry.mood} · Energy {entry.energyLevel}/5
                      {entry.sleepHours ? ` · ${entry.sleepHours}h sleep` : ''}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-medium text-[#2E232D]">
                      {entry.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      aria-label="Edit journal entry"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteJournalEntry(entry.id)}
                      aria-label="Delete journal entry"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE] hover:text-[#B4445B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {entry.body && (
                  <p className="mt-3 text-sm leading-relaxed text-[#6E5B6B] whitespace-pre-line">
                    {entry.body}
                  </p>
                )}

                <JournalPhotoPreview assetId={entry.photoAssetId} />
              </div>

              {entry.gratitude && (
                <div className="pt-3 border-t border-[#F2D8E4]">
                  <p className="text-[11px] font-medium text-[#927D8E]">Grateful for</p>
                  <p className="mt-0.5 text-xs text-[#2E232D]">{entry.gratitude}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Editor Modal */}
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
              onSubmit={handleSave}
              className="relative z-10 w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-[#2E232D]">
                  {editingId ? 'Edit Reflection' : 'New Reflection'}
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
                  <span className="text-xs font-medium text-[#6E5B6B]">Title</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calm morning Pilates"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-3 text-sm font-mono-num outline-none"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs font-medium text-[#6E5B6B]">How do you feel?</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors ${
                        mood === m
                          ? 'bg-[#D81B73] text-white'
                          : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">
                    Energy level ({energyLevel}/5)
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(Number(e.target.value))}
                    className="mt-3 w-full accent-[#D81B73]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E5B6B]">Sleep (hours)</span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    placeholder="e.g., 7.5"
                    className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm font-mono-num outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Gratitude note</span>
                <input
                  value={gratitude}
                  onChange={(e) => setGratitude(e.target.value)}
                  placeholder="One small thing that made today lovely..."
                  className="mt-1.5 w-full min-h-[44px] rounded-2xl bg-[#FFF4F8] px-4 text-sm outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#6E5B6B]">Reflection</span>
                <textarea
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write freely about your body, mind, and day..."
                  className="mt-1.5 w-full rounded-2xl bg-[#FFF4F8] p-4 text-sm outline-none focus:ring-2 focus:ring-[#FF5E8E]/60"
                />
              </label>

              <div>
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#FCE4EE] px-4 text-xs font-medium text-[#2E232D] hover:bg-[#F8BBD0]">
                  <ImageIcon className="h-3.5 w-3.5 text-[#D81B73]" />
                  <span>{photoPreviewUrl ? 'Change local photo' : 'Attach local photo (IndexedDB)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {photoPreviewUrl && (
                  <div className="mt-2 relative inline-block">
                    <img
                      src={photoPreviewUrl}
                      alt="Selected preview"
                      className="h-24 w-36 rounded-2xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (photoAssetId) void deleteMediaAsset(photoAssetId);
                        setPhotoAssetId(undefined);
                        setPhotoPreviewUrl(null);
                      }}
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-[#2E232D] text-white flex items-center justify-center"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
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
