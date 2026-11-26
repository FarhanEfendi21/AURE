import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useLanguage } from '@/hooks/language-context';

export function OfflineBanner({ adminMode = false }: { adminMode?: boolean }) {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
        <span>{adminMode ? t('offline.adminBanner') : t('offline.publicBanner')}</span>
      </div>
    </div>
  );
}
