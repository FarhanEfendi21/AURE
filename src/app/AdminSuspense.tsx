import { Suspense, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/hooks/language-context';

export function AdminSuspense({ children }: { children: ReactNode }) {
  const { t } = useLanguage();

  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-dvh items-center justify-center gap-2.5 bg-[#FAF9F7] text-sm text-[#6B6B73] dark:bg-[#0B0B0D] dark:text-[#A1A1AA]"
        >
          <Loader2
            className="h-5 w-5 animate-spin text-[#18181B] dark:text-[#F4F4F5]"
            aria-hidden="true"
          />
          <span>{t('admin.loadingPanel')}</span>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
