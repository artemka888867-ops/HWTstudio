import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl bg-[#161D2B] border border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#F4F6FA] shadow-xl"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E5B567] shrink-0" />
      <span>Нет сети — редактор и экспорт .hwt работают офлайн, ИИ временно недоступен</span>
    </div>
  );
};
