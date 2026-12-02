import { Link } from 'react-router-dom';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { Button } from '@/components/ui/Button';

export function OfflinePage() {
  const { t } = useLanguage();

  useDocumentMeta({
    title: `${t('offlinePage.title')} — AURE`,
    description: t('offlinePage.body'),
    canonicalPath: '/offline',
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
        <WifiOff className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="font-display-serif text-3xl font-normal text-[#111827] dark:text-[#F4F4F5]">
        {t('offlinePage.title')}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#667085] dark:text-[#A1A1AA]">
        {t('offlinePage.body')}
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => window.location.reload()}>
          <span className="inline-flex items-center gap-2">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('offlinePage.retry')}
          </span>
        </Button>
        <Link
          to="/home"
          className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E5E7EB] px-5 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-[#16161B]"
        >
          {t('offlinePage.goHome')}
        </Link>
      </div>
    </div>
  );
}
