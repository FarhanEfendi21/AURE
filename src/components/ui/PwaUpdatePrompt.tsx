import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useLanguage } from '@/hooks/language-context';
import { Button } from '@/components/ui/Button';

export function PwaUpdatePrompt() {
  const { t } = useLanguage();
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateFn, setUpdateFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

    let cancelled = false;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const updateSW = registerSW({
          immediate: true,
          onNeedRefresh() {
            if (!cancelled) {
              setNeedRefresh(true);
            }
          },
          onOfflineReady() {},
        });
        setUpdateFn(() => updateSW);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-50 mx-auto max-w-md rounded-[14px] border border-[#E5E7EB] bg-white p-4 shadow-lg dark:border-white/[0.1] dark:bg-[#141418] lg:bottom-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
            {t('pwa.updateTitle')}
          </p>
          <p className="mt-0.5 text-xs text-[#667085] dark:text-[#A1A1AA]">{t('pwa.updateBody')}</p>
        </div>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label={t('common.close')}
          className="rounded-[8px] p-1 text-[#667085] hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={() => setNeedRefresh(false)}>
          {t('pwa.later')}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            if (updateFn) {
              void updateFn(true);
            } else {
              window.location.reload();
            }
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('pwa.reload')}
          </span>
        </Button>
      </div>
    </div>
  );
}
