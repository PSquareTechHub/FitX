/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { HerfitProvider, useHerfit } from './context/HerfitContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { FoodPage } from './pages/FoodPage';
import { WeightPage } from './pages/WeightPage';
import { WaterPage } from './pages/WaterPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { JournalPage } from './pages/JournalPage';
import { SettingsPage } from './pages/SettingsPage';

const HerfitRouter: React.FC = () => {
  const { activeRoute } = useHerfit();

  switch (activeRoute) {
    case 'workouts':
      return <WorkoutsPage />;
    case 'exercises':
      return <ExercisesPage />;
    case 'food':
      return <FoodPage />;
    case 'weight':
      return <WeightPage />;
    case 'water':
      return <WaterPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'journal':
      return <JournalPage />;
    case 'settings':
      return <SettingsPage />;
    case 'dashboard':
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HerfitProvider>
        <AppShell>
          <HerfitRouter />
        </AppShell>
      </HerfitProvider>
    </MotionConfig>
  );
}
