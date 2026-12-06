import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { AppLanguage } from '../types/plant';

export function OfflineIndicator({ lang }: { lang: AppLanguage }) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 inset-x-4 md:inset-x-auto md:start-5 z-50 flex items-center gap-2 rounded-xl bg-[#B45309] px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'en'
          ? 'Offline mode — showing saved garden & encyclopedia.'
          : 'وضع عدم الاتصال — يتم عرض حديقتك والموسوعة المحفوظة.'}
      </span>
    </div>
  );
}
