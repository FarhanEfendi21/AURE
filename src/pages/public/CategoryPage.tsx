import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, FolderOpen } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useCategoryBySlug, usePublicProducts, useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Input';
import type { AvailabilityStatus, CatalogSortOption } from '@/types/database';

export function CategoryPage() {
  const { t } = useLanguage();
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const { data: category, isLoading: catLoading, isError: catError } = useCategoryBySlug(slug);

  const avail = (searchParams.get('status') ?? 'all') as AvailabilityStatus | 'all';
  const sort = (searchParams.get('sort') ?? 'newest') as CatalogSortOption;
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  useDocumentMeta({
    title: category
      ? `${category.name} — ${store.store_name}`
      : `${t('home.categoriesHeading')} — ${store.store_name}`,
    description: category?.description ?? `${slug} — ${store.store_name}`,
    canonicalPath: `/categories/${slug}`,
  });

  const { data: productsData, isLoading: productsLoading } = usePublicProducts({
    categoryId: category?.id,
    availability: avail,
    includeSold: avail === 'sold' ? true : store.show_sold_products,
    sort,
    page,
    pageSize: 12,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'sort' && value === 'newest')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  if (catLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="h-8 w-48 rounded bg-[#E5E7EB] dark:bg-[#222228]" />
        <ProductGridSkeleton count={8} />
      </div>
    );
  }

  if (catError || !category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" aria-hidden="true" />}
          title={t('category.notFoundTitle')}
          description={t('category.notFoundDesc')}
          action={
            <Link
              to="/products"
              className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#111827] px-5 text-sm font-medium text-white hover:bg-[#1F2937] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              {t('category.viewAllProducts')}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex items-center gap-1.5 text-xs text-[#667085] dark:text-[#A1A1AA]"
      >
        <Link to="/" className="hover:text-[#111827] dark:hover:text-[#F4F4F5]">
          {t('nav.home')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link to="/products" className="hover:text-[#111827] dark:hover:text-[#F4F4F5]">
          {t('nav.collections')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-[#111827] dark:text-[#F4F4F5]" aria-current="page">
          {category.name}
        </span>
      </nav>

      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/[0.08]">
        <div>
          <h1 className="font-display-serif text-3xl sm:text-4xl font-normal text-[#111827] dark:text-[#F4F4F5]">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-1.5 max-w-2xl text-sm text-[#667085] dark:text-[#A1A1AA]">
              {category.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            aria-label={t('catalog.allStatuses')}
            value={avail}
            onChange={(e) => updateParam('status', e.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="all">{t('catalog.allStatuses')}</option>
            <option value="available">{t('availability.available')}</option>
            <option value="reserved">{t('availability.reserved')}</option>
            <option value="sold">{t('availability.sold')}</option>
          </Select>

          <Select
            aria-label={t('catalog.sortNewest')}
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="w-auto min-w-[155px]"
          >
            <option value="newest">{t('catalog.sortNewest')}</option>
            <option value="price_asc">{t('catalog.sortPriceAsc')}</option>
            <option value="price_desc">{t('catalog.sortPriceDesc')}</option>
          </Select>
        </div>
      </div>

      <div className="mt-6">
        {productsLoading ? (
          <ProductGridSkeleton count={8} />
        ) : !productsData || productsData.items.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-5 w-5" aria-hidden="true" />}
            title={t('category.emptyTitle', { name: category.name })}
            description={t('category.emptyDesc')}
            action={
              <Link
                to="/products"
                className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22]"
              >
                {t('category.browseOthers')}
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {productsData.items.map((product, idx) => (
                <ProductCard key={product.id} product={product} priority={idx < 4} />
              ))}
            </div>
            <Pagination
              page={productsData.page}
              totalPages={productsData.totalPages}
              totalItems={productsData.total}
              onPageChange={(nextPage) => {
                updateParam('page', String(nextPage));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
