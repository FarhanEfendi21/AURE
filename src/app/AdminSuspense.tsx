import { Suspense, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export function AdminSuspense({ children }: { children: ReactNode }) {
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
          <span>Memuat panel admin…</span>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
