import { useLanguage } from '@/hooks/language-context';

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-[12px] border border-[#EAE8E3] bg-white animate-pulse dark:border-white/[0.08] dark:bg-[#141418]"
    >
      <div className="aspect-[4/5] w-full bg-[#EFECE6] dark:bg-[#1C1C22]" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 rounded bg-[#EFECE6] dark:bg-[#1E1E24]" />
        <div className="h-4 w-4/5 rounded bg-[#E7E5E0] dark:bg-[#26262E]" />
        <div className="h-4 w-1/2 rounded bg-[#E7E5E0] dark:bg-[#26262E]" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-label={t('catalog.loadingProducts')}
      className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function CircularGallerySkeleton() {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-label={t('catalog.loadingProducts')}
      className="relative flex h-[440px] sm:h-[520px] lg:h-[560px] w-full items-center justify-center overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="flex items-center justify-center gap-5 sm:gap-7 lg:gap-8 animate-pulse"
      >
        {[-2, -1, 0, 1, 2].map((offset) => {
          const abs = Math.abs(offset);
          const visibilityClass =
            abs === 2 ? 'hidden lg:flex' : abs === 1 ? 'hidden sm:flex' : 'flex';
          const archShiftClass =
            abs === 2
              ? 'translate-y-5 scale-[0.92] opacity-55'
              : abs === 1
                ? 'translate-y-2 scale-[0.96] opacity-80'
                : 'translate-y-0 scale-100';

          return (
            <div
              key={offset}
              className={`${visibilityClass} flex-col items-center gap-3 ${archShiftClass}`}
            >
              <div className="h-[264px] w-[206px] sm:h-[312px] sm:w-[243px] lg:h-[336px] lg:w-[262px] rounded-[12px] border border-[#E2DFD7] bg-[#EFECE6] dark:border-white/[0.1] dark:bg-[#18181E]" />
              <div className="h-4 w-28 rounded bg-[#E7E5E0] dark:bg-[#22222A]" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  const { t } = useLanguage();
  return (
    <div role="status" aria-label={t('common.loading')} className="grid gap-8 lg:grid-cols-12 animate-pulse">
      <div className="lg:col-span-7 space-y-3">
        <div className="aspect-[4/5] w-full rounded-[14px] bg-[#EFECE6] dark:bg-[#1C1C22]" />
        <div className="grid grid-cols-5 gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-[8px] bg-[#EFECE6] dark:bg-[#1C1C22]" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 space-y-4">
        <div className="h-4 w-24 rounded bg-[#EFECE6] dark:bg-[#1C1C22]" />
        <div className="h-8 w-3/4 rounded bg-[#E7E5E0] dark:bg-[#26262E]" />
        <div className="h-7 w-1/3 rounded bg-[#E7E5E0] dark:bg-[#26262E]" />
        <div className="space-y-2 pt-4">
          <div className="h-4 w-full rounded bg-[#EFECE6] dark:bg-[#1C1C22]" />
          <div className="h-4 w-11/12 rounded bg-[#EFECE6] dark:bg-[#1C1C22]" />
          <div className="h-4 w-4/5 rounded bg-[#EFECE6] dark:bg-[#1C1C22]" />
        </div>
        <div className="h-12 w-full rounded-[10px] bg-[#E7E5E0] dark:bg-[#26262E] mt-6" />
      </div>
    </div>
  );
}
