import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, RefreshCw, Search, X } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { usePublicCategories, usePublicProducts, useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Button } from '@/components/ui/Button';
import { FilterDropdown, type FilterDropdownOption } from '@/components/ui/FilterDropdown';
import type { AvailabilityStatus, CatalogSortOption } from '@/types/database';

const VALID_AVAIL: Array<AvailabilityStatus | 'all'> = ['all', 'available', 'reserved', 'sold'];
const VALID_SORT: CatalogSortOption[] = ['newest', 'price_asc', 'price_desc'];

export function CatalogPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  useDocumentMeta({
    title: `${t('catalog.title')} — ${store.store_name}`,
    description: t('catalog.subtitle'),
    canonicalPath: '/products',
  });

  const urlSearch = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('category') ?? '';
  const rawAvail = searchParams.get('status') ?? 'all';
  const urlAvail = (VALID_AVAIL.includes(rawAvail as AvailabilityStatus | 'all')
    ? rawAvail
    : 'all') as AvailabilityStatus | 'all';
  const rawSort = searchParams.get('sort') ?? 'newest';
  const urlSort = (VALID_SORT.includes(rawSort as CatalogSortOption)
    ? rawSort
    : 'newest') as CatalogSortOption;
  const urlPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === 'all' || (key === 'sort' && value === 'newest')) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;
    const handle = window.setTimeout(() => {
      updateParams({ q: trimmed || null });
    }, 300);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const { data: categories = [] } = usePublicCategories();

  const { data, isLoading, isError, error, isFetching, refetch } = usePublicProducts({
    search: urlSearch || undefined,
    categorySlug: urlCategory || undefined,
    availability: urlAvail,
    includeSold: urlAvail === 'sold' ? true : store.show_sold_products,
    sort: urlSort,
    page: urlPage,
    pageSize: 12,
  });

  const hasActiveFilters = Boolean(urlSearch || urlCategory || urlAvail !== 'all' || urlSort !== 'newest');

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const statusOptions: FilterDropdownOption[] = [
    { value: 'all', label: t('catalog.allStatuses') },
    {
      value: 'available',
      label: t('availability.available'),
      dotClass: 'bg-emerald-500',
    },
    {
      value: 'reserved',
      label: t('availability.reserved'),
      dotClass: 'bg-amber-500',
    },
    {
      value: 'sold',
      label: t('availability.sold'),
      dotClass: 'bg-zinc-400 dark:bg-zinc-500',
    },
  ];

  const sortOptions: FilterDropdownOption[] = [
    { value: 'newest', label: t('catalog.sortNewest') },
    { value: 'price_asc', label: t('catalog.sortPriceAsc') },
    { value: 'price_desc', label: t('catalog.sortPriceDesc') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-[#EAE8E3] pb-6 dark:border-white/[0.08]">
        <h1 className="font-display-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
          {t('catalog.title')}
        </h1>
        <p className="mt-1.5 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">{t('catalog.subtitle')}</p>
      </div>

      {/* Editorial Filter & Search Bar */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="catalog-search" className="sr-only">
              {t('catalog.searchPlaceholder')}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C9A94] dark:text-[#71717A]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              name="q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('catalog.searchPlaceholder')}
              autoComplete="off"
              className="h-10 w-full rounded-[10px] border border-[#EAE8E3] bg-white pl-10 pr-9 text-sm text-[#18181B] placeholder:text-[#9C9A94] shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-colors duration-150 hover:border-[#D4D1C9] focus:border-[#18181B] focus-visible:outline-none dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:placeholder:text-[#71717A] dark:shadow-none dark:hover:border-white/20 dark:focus:border-white/30"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ q: null });
                }}
                aria-label={t('catalog.clearSearch')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[6px] p-1 text-[#71717A] transition-colors hover:bg-[#F5F3EF] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FilterDropdown
              ariaLabel={t('catalog.allStatuses')}
              value={urlAvail}
              options={statusOptions}
              active={urlAvail !== 'all'}
              onChange={(nextVal) => updateParams({ status: nextVal })}
              className="flex-1 sm:flex-initial sm:min-w-[148px]"
            />

            <FilterDropdown
              ariaLabel={t('catalog.sortNewest')}
              value={urlSort}
              options={sortOptions}
              active={urlSort !== 'newest'}
              icon={<ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.6} />}
              align="right"
              onChange={(nextVal) => updateParams({ sort: nextVal })}
              className="flex-1 sm:flex-initial sm:min-w-[160px]"
            />

            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching || !isOnline}
              aria-label={t('common.refresh')}
              title={t('common.refresh')}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#EAE8E3] bg-white text-[#71717A] transition-colors duration-150 hover:border-[#D4D1C9] hover:text-[#18181B] disabled:opacity-50 dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#A1A1AA] dark:hover:border-white/20 dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Category Pills + Result Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {categories.length > 0 ? (
            <div
              role="tablist"
              aria-label={t('catalog.allCategories')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={urlCategory === ''}
                onClick={() => updateParams({ category: null })}
                className={`inline-flex h-8.5 items-center rounded-[8px] px-3.5 text-xs sm:text-[13px] font-medium transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                  urlCategory === ''
                    ? 'border border-[#E7E5E0] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none'
                    : 'border border-transparent bg-[#EFECE6]/80 text-[#6B6860] hover:bg-[#E7E3DB] hover:text-[#18181B] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {t('home.allTab')}
              </button>
              {categories.map((cat) => {
                const isActive = urlCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => updateParams({ category: cat.slug })}
                    className={`inline-flex h-8.5 items-center rounded-[8px] px-3.5 text-xs sm:text-[13px] font-medium transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                      isActive
                        ? 'border border-[#E7E5E0] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none'
                        : 'border border-transparent bg-[#EFECE6]/80 text-[#6B6860] hover:bg-[#E7E3DB] hover:text-[#18181B] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <span aria-hidden="true" />
          )}

          <div className="flex items-center gap-3 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            <span className="tabular-nums">
              {isLoading
                ? t('catalog.loadingProducts')
                : t('catalog.foundCount', { count: data?.total ?? 0 })}
            </span>
            {!isOnline && data && data.items.length > 0 && (
              <span className="rounded-[6px] bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-950/60 dark:border-amber-800/60 dark:text-amber-300">
                {t('catalog.cachedBadge')}
              </span>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 font-medium text-[#18181B] underline decoration-[#D4D1C9] underline-offset-4 transition-colors hover:decoration-[#18181B] dark:text-[#F4F4F5] dark:decoration-white/25 dark:hover:decoration-[#F4F4F5] cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>{t('catalog.clearFilters')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <ProductGridSkeleton count={8} />
        ) : isError ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title={t('catalog.loadErrorTitle')}
            description={error instanceof Error ? error.message : t('catalog.loadErrorDesc')}
            action={<Button onClick={() => void refetch()}>{t('common.retry')}</Button>}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title={hasActiveFilters ? t('catalog.noResultTitle') : t('catalog.emptyTitle')}
            description={hasActiveFilters ? t('catalog.noResultDesc') : t('catalog.emptyDesc')}
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={clearAllFilters}>
                  {t('catalog.showAll')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {data.items.map((product, idx) => (
                <ProductCard key={product.id} product={product} priority={idx < 4} />
              ))}
            </div>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalItems={data.total}
              onPageChange={(nextPage) => {
                updateParams({ page: String(nextPage) }, false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
