import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg bg-[#3b1557] border border-[#7c3aed] px-3.5 py-2 text-xs font-medium text-[#f4efff]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#d8b4fe] shrink-0" />
      <span>لا يوجد اتصال بالإنترنت — يتم عرض البيانات المحفوظة</span>
    </div>
  );
}
