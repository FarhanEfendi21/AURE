export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white dark:border-white/[0.08] dark:bg-[#141418]"
    >
      <div className="aspect-[4/5] w-full bg-[#F3F4F6] dark:bg-[#1C1C22]" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 rounded bg-[#F3F4F6] dark:bg-[#1E1E24]" />
        <div className="h-4 w-4/5 rounded bg-[#E5E7EB] dark:bg-[#26262E]" />
        <div className="h-4 w-1/2 rounded bg-[#E5E7EB] dark:bg-[#26262E]" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Memuat produk…"
      className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Memuat detail produk…" className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-3">
        <div className="aspect-[4/5] w-full rounded-[14px] bg-[#F3F4F6] dark:bg-[#1C1C22]" />
        <div className="grid grid-cols-5 gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-[8px] bg-[#F3F4F6] dark:bg-[#1C1C22]" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 space-y-4">
        <div className="h-4 w-24 rounded bg-[#F3F4F6] dark:bg-[#1C1C22]" />
        <div className="h-8 w-3/4 rounded bg-[#E5E7EB] dark:bg-[#26262E]" />
        <div className="h-7 w-1/3 rounded bg-[#E5E7EB] dark:bg-[#26262E]" />
        <div className="space-y-2 pt-4">
          <div className="h-4 w-full rounded bg-[#F3F4F6] dark:bg-[#1C1C22]" />
          <div className="h-4 w-11/12 rounded bg-[#F3F4F6] dark:bg-[#1C1C22]" />
          <div className="h-4 w-4/5 rounded bg-[#F3F4F6] dark:bg-[#1C1C22]" />
        </div>
        <div className="h-12 w-full rounded-[10px] bg-[#E5E7EB] dark:bg-[#26262E] mt-6" />
      </div>
    </div>
  );
}
