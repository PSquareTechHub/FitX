import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  BookOpen,
  Droplets,
  Dumbbell,
  Home,
  Menu,
  Scale,
  Settings,
  Utensils,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useHerfit } from '../../context/HerfitContext';
import { NavRoute } from '../../types/herfit';
import { HerfitBrandMark } from '../ui/HerfitBrandMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { OfflineIndicator } from '../ui/OfflineIndicator';

interface NavItem {
  id: NavRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: Home },
  { id: 'workouts', label: 'Workouts', shortLabel: 'Workouts', icon: Dumbbell },
  { id: 'exercises', label: 'Exercise Library', shortLabel: 'Exercises', icon: Activity },
  { id: 'food', label: 'Nutrition', shortLabel: 'Food', icon: Utensils },
  { id: 'weight', label: 'Weight Tracker', shortLabel: 'Weight', icon: Scale },
  { id: 'water', label: 'Water Tracker', shortLabel: 'Water', icon: Droplets },
  { id: 'analytics', label: 'Progress', shortLabel: 'Progress', icon: BarChart3 },
  { id: 'journal', label: 'Wellness Journal', shortLabel: 'Journal', icon: BookOpen },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_IDS: NavRoute[] = ['dashboard', 'workouts', 'exercises', 'food'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeRoute, setActiveRoute, storageWarning, dismissStorageWarning, toast } =
    useHerfit();
  const [moreOpen, setMoreOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeRoute) || NAV_ITEMS[0];
  const isMoreActive = !MOBILE_PRIMARY_IDS.includes(activeRoute);

  const navigate = (route: NavRoute) => {
    setActiveRoute(route);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh text-[#2E232D] flex">
      {/* Desktop Sidebar — crisp white with signature left pink indicator bar */}
      <aside className="hidden md:flex md:flex-col md:w-60 lg:w-[248px] shrink-0 bg-white border-r border-[#F2D8E4] sticky top-0 h-dvh shadow-[4px_0_24px_-12px_rgba(216,27,115,0.08)]">
        <div className="px-6 pt-8 pb-6 flex items-center gap-3">
          <HerfitBrandMark size={36} />
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="font-display text-2xl font-semibold tracking-tight text-[#2E232D] whitespace-nowrap"
          >
            herfit<span className="text-[#FF5588]">.</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-2 space-y-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`relative w-full min-h-[46px] flex items-center gap-3.5 pl-6 pr-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#D81B73]'
                    : 'text-[#6E5B6B] hover:text-[#2E232D] hover:bg-[#FFF4F8]'
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="desktop-nav-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      className="absolute inset-y-0.5 right-3 left-0 rounded-r-2xl bg-gradient-to-r from-[#FCE4EE] to-[#FFF6FA]"
                    />
                    <motion.span
                      layoutId="desktop-nav-bar"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      className="absolute left-0 inset-y-1.5 w-[4px] rounded-r-full bg-gradient-to-b from-[#FF5588] to-[#8C0E75]"
                    />
                  </>
                )}
                <Icon
                  className={`relative z-10 h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-[#D81B73]' : 'text-[#927D8E]'
                  }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F2D8E4] space-y-3">
          <PWAInstallButton variant="sidebar" />
          <p className="text-[11px] leading-relaxed text-[#927D8E] px-1">
            Private &amp; offline-ready. Saved locally on this device.
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Compact Top Header (<= 52px) */}
        <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/92 backdrop-blur-md border-b border-[#F2D8E4] px-4 flex items-center justify-between gap-3 pt-safe">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 min-w-0"
          >
            <HerfitBrandMark size={28} />
            <span className="font-display text-lg font-semibold tracking-tight text-[#2E232D] truncate">
              {activeRoute === 'dashboard' ? 'herfit.' : currentNav.label}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('settings')}
            aria-label="Open Settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE] shrink-0"
          >
            <Settings className="h-[19px] w-[19px]" />
          </button>
        </header>

        {/* Storage Error Banner if needed */}
        {storageWarning && (
          <div className="mx-4 mt-3 md:mx-8 flex items-center justify-between gap-3 rounded-2xl bg-[#FCE4EE] px-4 py-3 text-sm text-[#2E232D]">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D81B73]" />
              <span className="truncate sm:whitespace-normal">{storageWarning}</span>
            </div>
            <button
              type="button"
              onClick={dismissStorageWarning}
              aria-label="Dismiss warning"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/60 shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:py-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#F2D8E4] pb-safe"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-5 h-16 items-center px-1">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeRoute === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className="flex flex-col items-center justify-center min-h-[44px] gap-0.5 px-1"
              >
                <span
                  className={`inline-flex items-center justify-center h-8 w-12 rounded-full transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-[#FF5E8E] to-[#D81B73] text-white'
                      : 'text-[#927D8E]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span
                  className={`text-[10px] font-medium whitespace-nowrap ${
                    active ? 'text-[#D81B73]' : 'text-[#927D8E]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center min-h-[44px] gap-0.5 px-1"
          >
            <span
              className={`inline-flex items-center justify-center h-8 w-12 rounded-full transition-colors ${
                isMoreActive
                  ? 'bg-gradient-to-r from-[#FF5E8E] to-[#D81B73] text-white'
                  : 'text-[#927D8E]'
              }`}
            >
              <Menu className="h-[18px] w-[18px]" />
            </span>
            <span
              className={`text-[10px] font-medium whitespace-nowrap ${
                isMoreActive ? 'text-[#D81B73]' : 'text-[#927D8E]'
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="absolute inset-0 bg-[#2E232D]/35 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 360 }}
              className="relative z-10 w-full rounded-t-[28px] bg-white px-5 pt-3 pb-8 shadow-2xl pb-safe"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#F2D8E4]" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl font-medium text-[#2E232D]">
                  More Wellness
                </h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {NAV_ITEMS.filter((n) => !MOBILE_PRIMARY_IDS.includes(n.id)).map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`min-h-[56px] flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#FCE4EE] text-[#D81B73]'
                          : 'bg-[#FFF4F8] text-[#2E232D] hover:bg-[#FCE4EE]/70'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0 text-[#D81B73]" />
                      <span className="truncate">{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5">
                <PWAInstallButton variant="sidebar" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 flex items-center gap-2.5 rounded-full bg-[#2E232D] px-4 py-2.5 text-sm font-medium text-white shadow-xl"
            role="status"
          >
            {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 text-[#FF87AC]" />}
            {toast.tone === 'error' && <AlertTriangle className="h-4 w-4 text-[#FF87AC]" />}
            {toast.tone === 'info' && <Info className="h-4 w-4 text-[#FF87AC]" />}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />
    </div>
  );
};
