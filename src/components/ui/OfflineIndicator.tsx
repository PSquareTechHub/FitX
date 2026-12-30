import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 md:bottom-5 md:left-5 flex items-center gap-2 rounded-full bg-[#393039] px-4 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-[#F8BBD0]" />
      <span>Offline mode — local data remains saved</span>
    </div>
  );
};
