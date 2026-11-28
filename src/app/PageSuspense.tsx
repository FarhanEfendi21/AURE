import { Suspense, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/hooks/language-context';

interface PageSuspenseProps {
  children: ReactNode;
  fullScreen?: boolean;
}

export function PageSuspense({ children, fullScreen = false }: PageSuspenseProps) {
  const { t } = useLanguage();

  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-center gap-2.5 text-sm text-[#6B6B73] dark:text-[#A1A1AA] ${
            fullScreen
              ? 'min-h-dvh bg-white dark:bg-[#0B0B0D]'
              : 'min-h-[50vh] bg-transparent py-16'
          }`}
        >
          <Loader2
            className="h-5 w-5 animate-spin text-[#18181B] dark:text-[#F4F4F5]"
            aria-hidden="true"
          />
          <span>{t('common.loading')}</span>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
