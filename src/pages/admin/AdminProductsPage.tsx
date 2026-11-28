import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowUpDown,
  Edit3,
  ExternalLink,
  ImageOff,
  Package,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  useAdminCategories,
  useAdminProducts,
  useQuickUpdateProductStatus,
} from '@/hooks/useStoreData';
import {
  formatDateJakarta,
  formatRupiah,
  getAvailabilityLabel,
  getCoverProductImage,
  getPublicationLabel,
} from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { AvailabilityBadge, ConditionBadge, PublicationBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterDropdown, type FilterDropdownOption } from '@/components/ui/FilterDropdown';
import { Pagination } from '@/components/ui/Pagination';
import type {
  AdminProductFilters,
  AvailabilityStatus,
  ProductWithRelations,
  PublicationStatus,
} from '@/types/database';

interface PendingAction {
  product: ProductWithRelations;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  updates: {
    publication_status?: PublicationStatus;
    availability_status?: AvailabilityStatus;
    is_featured?: boolean;
  };
}

const VALID_PUB: Array<PublicationStatus | 'all'> = ['all', 'published', 'draft', 'archived'];
const VALID_AVAIL: Array<AvailabilityStatus | 'all'> = ['all', 'available', 'reserved', 'sold'];
const VALID_SORT: Array<NonNullable<AdminProductFilters['sort']>> = [
  'updated_desc',
  'newest',
  'price_asc',
  'price_desc',
  'name_asc',
];

export function AdminProductsPage() {
  const { locale, t } = useLanguage();
  useDocumentMeta({
    title: `${t('admin.productsTitle')} — AURE`,
    description: t('admin.productsSubtitle'),
  });

  const isOnline = useOnlineStatus();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const urlSearch = searchParams.get('q') ?? '';
  const rawPub = searchParams.get('pub') ?? 'all';
  const pubFilter = (VALID_PUB.includes(rawPub as PublicationStatus | 'all')
    ? rawPub
    : 'all') as PublicationStatus | 'all';
  const rawAvail = searchParams.get('status') ?? 'all';
  const availFilter = (VALID_AVAIL.includes(rawAvail as AvailabilityStatus | 'all')
    ? rawAvail
    : 'all') as AvailabilityStatus | 'all';
  const categoryFilter = searchParams.get('category') || 'all';
  const rawSort = searchParams.get('sort') ?? 'updated_desc';
  const sort = (VALID_SORT.includes(rawSort as NonNullable<AdminProductFilters['sort']>)
    ? rawSort
    : 'updated_desc') as NonNullable<AdminProductFilters['sort']>;
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (
        !value ||
        value === 'all' ||
        (key === 'sort' && value === 'updated_desc') ||
        (key === 'page' && value === '1')
      ) {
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

  const returnTo = `${location.pathname}${location.search}`;

  const { data: categories = [] } = useAdminCategories();
  const { data, isLoading, isError, error, refetch } = useAdminProducts({
    search: urlSearch || undefined,
    publicationStatus: pubFilter,
    availabilityStatus: availFilter,
    categoryId: categoryFilter,
    sort,
    page,
    pageSize: 15,
  });

  const quickUpdate = useQuickUpdateProductStatus();

  const requestAvailabilityChange = (
    product: ProductWithRelations,
    nextStatus: AvailabilityStatus,
  ) => {
    if (product.availability_status === nextStatus) return;
    const statusLabel = getAvailabilityLabel(nextStatus, locale);
    setPendingAction({
      product,
      title: t('admin.confirmAvailTitle', { status: statusLabel }),
      description: t('admin.confirmAvailDesc', { name: product.name, status: statusLabel }),
      confirmLabel: t('admin.confirmAvailCta', { status: statusLabel }),
      variant: nextStatus === 'sold' ? 'danger' : 'primary',
      updates: { availability_status: nextStatus },
    });
  };

  const requestPublicationChange = (
    product: ProductWithRelations,
    nextStatus: PublicationStatus,
  ) => {
    if (product.publication_status === nextStatus) return;
    const pubLabel = getPublicationLabel(nextStatus, locale);
    setPendingAction({
      product,
      title:
        nextStatus === 'archived'
          ? t('admin.confirmArchiveTitle')
          : t('admin.confirmPubTitle', { status: pubLabel }),
      description:
        nextStatus === 'archived'
          ? t('admin.confirmArchiveDesc', { name: product.name })
          : t('admin.confirmPubDesc', { name: product.name, status: pubLabel }),
      confirmLabel:
        nextStatus === 'archived' ? t('admin.confirmArchiveCta') : t('adminForm.saveChanges'),
      variant: nextStatus === 'archived' ? 'danger' : 'primary',
      updates: { publication_status: nextStatus },
    });
  };

  const handleToggleFeatured = async (product: ProductWithRelations) => {
    if (!isOnline) {
      toast.error('Tidak dapat mengubah produk saat offline.');
      return;
    }
    try {
      await quickUpdate.mutateAsync({
        id: product.id,
        updates: { is_featured: !product.is_featured },
      });
      toast.success(
        !product.is_featured
          ? `“${product.name}” ditandai sebagai produk unggulan.`
          : `“${product.name}” dihapus dari produk unggulan.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui produk unggulan.');
    }
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    try {
      await quickUpdate.mutateAsync({
        id: pendingAction.product.id,
        updates: pendingAction.updates,
      });
      toast.success(`Status “${pendingAction.product.name}” berhasil diperbarui.`);
      setPendingAction(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const pubTabs: Array<{ value: PublicationStatus | 'all'; label: string }> = [
    { value: 'all', label: t('home.allTab') },
    { value: 'published', label: t('publication.published') },
    { value: 'draft', label: t('publication.draft') },
    { value: 'archived', label: t('publication.archived') },
  ];

  const availOptions: FilterDropdownOption[] = [
    { value: 'all', label: t('catalog.allStatuses') },
    { value: 'available', label: t('availability.available'), dotClass: 'bg-emerald-500' },
    { value: 'reserved', label: t('availability.reserved'), dotClass: 'bg-amber-500' },
    { value: 'sold', label: t('availability.sold'), dotClass: 'bg-zinc-400 dark:bg-zinc-500' },
  ];

  const categoryOptions: FilterDropdownOption[] = [
    { value: 'all', label: t('catalog.allCategories') },
    ...categories.map((cat) => ({
      value: cat.id,
      label: `${cat.name}${!cat.is_active ? t('admin.inactiveSuffix') : ''}`,
    })),
  ];

  const sortOptions: FilterDropdownOption[] = [
    { value: 'updated_desc', label: t('admin.sortUpdatedDesc') },
    { value: 'newest', label: t('catalog.sortNewest') },
    { value: 'price_asc', label: t('catalog.sortPriceAsc') },
    { value: 'price_desc', label: t('catalog.sortPriceDesc') },
    { value: 'name_asc', label: t('admin.sortNameAsc') },
  ];

  const hasActiveFilters = Boolean(
    urlSearch ||
      pubFilter !== 'all' ||
      availFilter !== 'all' ||
      categoryFilter !== 'all' ||
      sort !== 'updated_desc',
  );

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {t('admin.productsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
            {t('admin.productsSubtitle')}
          </p>
        </div>

        <Link
          to="/admin/products/new"
          state={{ returnTo }}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('admin.addProduct')}</span>
        </Link>
      </div>

      {/* Minimalist Two-Tier Filter Bar */}
      <div className="space-y-3">
        {/* Search + Flexible Dropdown Controls */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="admin-product-search" className="sr-only">
              {t('catalog.searchPlaceholder')}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C9A94] dark:text-[#71717A]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <input
              id="admin-product-search"
              name="q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('admin.searchProductsPlaceholder')}
              autoComplete="off"
              className="h-10 w-full rounded-[10px] border border-[#EAE8E3] bg-white pl-10 pr-9 text-sm text-[#18181B] placeholder:text-[#9C9A94] shadow-[0_1px_2px_rgba(24,24,27,0.03)] hover:border-[#D4D1C9] focus:border-[#18181B] focus-visible:outline-none dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:placeholder:text-[#71717A] dark:shadow-none dark:hover:border-white/20 dark:focus:border-white/30 transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ q: null });
                }}
                aria-label={t('catalog.clearSearch')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[6px] p-1 text-[#71717A] hover:bg-[#F5F3EF] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <FilterDropdown
              ariaLabel={t('catalog.allCategories')}
              value={categoryFilter}
              options={categoryOptions}
              active={categoryFilter !== 'all'}
              onChange={(val) => updateParams({ category: val })}
              className="min-w-[140px] flex-1 sm:flex-initial"
            />

            <FilterDropdown
              ariaLabel={t('catalog.allStatuses')}
              value={availFilter}
              options={availOptions}
              active={availFilter !== 'all'}
              onChange={(val) => updateParams({ status: val })}
              className="min-w-[136px] flex-1 sm:flex-initial"
            />

            <FilterDropdown
              ariaLabel={t('admin.sortLabel')}
              value={sort}
              options={sortOptions}
              active={sort !== 'updated_desc'}
              icon={<ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.6} />}
              align="right"
              onChange={(val) => updateParams({ sort: val })}
              className="min-w-[162px] flex-1 sm:flex-initial"
            />
          </div>
        </div>

        {/* Publication Status Tabs + Result Count & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={t('admin.pubStatusLabel')}
            className="flex flex-wrap items-center gap-1.5"
          >
            {pubTabs.map((tab) => {
              const isActive = pubFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => updateParams({ pub: tab.value })}
                  className={`inline-flex h-8.5 items-center rounded-[8px] px-3.5 text-xs sm:text-[13px] font-medium transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                    isActive
                      ? 'border border-[#E7E5E0] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none'
                      : 'border border-transparent bg-[#EFECE6]/80 text-[#6B6860] hover:bg-[#E7E3DB] hover:text-[#18181B] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            <span className="tabular-nums">
              {isLoading
                ? t('catalog.loadingProducts')
                : t('catalog.foundCount', { count: data?.total ?? 0 })}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-[#18181B] underline decoration-[#D4D1C9] underline-offset-4 transition-colors hover:decoration-[#18181B] dark:text-[#F4F4F5] dark:decoration-white/25 dark:hover:decoration-[#F4F4F5] cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>{t('catalog.clearFilters')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3 rounded-[14px] border border-[#EAE8E3] bg-white p-5 dark:border-white/[0.08] dark:bg-[#141418]">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded bg-[#FAF9F7] dark:bg-[#1A1A20]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          title={t('catalog.loadErrorTitle')}
          description={error instanceof Error ? error.message : t('catalog.loadErrorDesc')}
          action={<Button onClick={() => void refetch()}>{t('common.retry')}</Button>}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          title={t('admin.noMatchTitle')}
          description={t('admin.noMatchDesc')}
          action={
            <Link
              to="/admin/products/new"
              state={{ returnTo }}
              className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
            >
              {t('admin.addProduct')}
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-[14px] border border-[#EAE8E3] bg-white dark:border-white/[0.08] dark:bg-[#141418]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EAE8E3] bg-[#FAF9F7] text-xs font-medium text-[#6B6B73] dark:border-white/[0.08] dark:bg-[#18181D] dark:text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3">{t('admin.colProduct')}</th>
                  <th className="px-4 py-3">{t('admin.colPrice')}</th>
                  <th className="px-4 py-3">{t('admin.colPublication')}</th>
                  <th className="px-4 py-3">{t('admin.colAvailability')}</th>
                  <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE8E3] dark:divide-white/[0.06]">
                {data.items.map((product) => {
                  const cover = getCoverProductImage(product.product_images);
                  const coverUrl = cover ? getPublicImageUrl(cover.storage_path) : '';

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-[#FAF9F7] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-12 w-10 shrink-0 overflow-hidden rounded-[8px] border border-[#EAE8E3] bg-[#F3F1EC] dark:border-white/[0.08]">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt=""
                                width={40}
                                height={48}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#9C9A94] dark:text-[#71717A]">
                                <ImageOff className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/admin/products/${product.id}/edit`}
                              state={{ returnTo }}
                              className="block max-w-[260px] truncate font-medium text-[#18181B] hover:underline dark:text-[#F4F4F5]"
                            >
                              {product.name}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
                              <span>{product.category?.name ?? t('admin.noCategory')}</span>
                              <span>·</span>
                              <ConditionBadge condition={product.condition} className="py-0 text-[11px]" />
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-[#18181B] dark:text-[#F4F4F5] tabular-nums whitespace-nowrap">
                        {formatRupiah(product.price)}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <PublicationBadge status={product.publication_status} />
                          <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                            {formatDateJakarta(product.updated_at, false, locale)}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Ubah ketersediaan ${product.name}`}
                          value={product.availability_status}
                          disabled={!isOnline || quickUpdate.isPending}
                          onChange={(e) =>
                            requestAvailabilityChange(product, e.target.value as AvailabilityStatus)
                          }
                          className="h-9 rounded-[8px] border border-[#EAE8E3] bg-white px-2.5 text-xs font-medium text-[#18181B] hover:border-[#D4D1C9] disabled:opacity-50 dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:border-white/20"
                        >
                          <option value="available">{t('availability.available')}</option>
                          <option value="reserved">{t('availability.reserved')}</option>
                          <option value="sold">{t('availability.sold')}</option>
                        </select>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={!isOnline || quickUpdate.isPending}
                            onClick={() => void handleToggleFeatured(product)}
                            aria-label={
                              product.is_featured
                                ? `Hapus ${product.name} dari produk unggulan`
                                : `Jadikan ${product.name} produk unggulan`
                            }
                            title={product.is_featured ? 'Produk unggulan' : 'Tandai unggulan'}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors cursor-pointer disabled:opacity-50 ${
                              product.is_featured
                                ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-400'
                                : 'border-[#EAE8E3] text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${product.is_featured ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>

                          {product.publication_status === 'published' && (
                            <Link
                              to={`/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka halaman publik ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#EAE8E3] text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                            >
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          )}

                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            state={{ returnTo }}
                            aria-label={`Edit ${product.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#EAE8E3] bg-white px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('common.edit')}</span>
                          </Link>

                          {product.publication_status !== 'archived' ? (
                            <button
                              type="button"
                              disabled={!isOnline || quickUpdate.isPending}
                              onClick={() => requestPublicationChange(product, 'archived')}
                              aria-label={`${t('admin.archive')} ${product.name}`}
                              title={t('admin.archive')}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#EAE8E3] text-[#71717A] hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer disabled:opacity-50"
                            >
                              <Archive className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!isOnline || quickUpdate.isPending}
                              onClick={() => requestPublicationChange(product, 'published')}
                              className="inline-flex h-8 items-center rounded-[8px] border border-[#EAE8E3] bg-white px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229] cursor-pointer disabled:opacity-50"
                            >
                              {t('admin.restore')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {data.items.map((product) => {
              const cover = getCoverProductImage(product.product_images);
              const coverUrl = cover ? getPublicImageUrl(cover.storage_path) : '';

              return (
                <div
                  key={product.id}
                  className="rounded-[14px] border border-[#EAE8E3] bg-white p-4 space-y-3 dark:border-white/[0.08] dark:bg-[#141418]"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-[8px] border border-[#EAE8E3] bg-[#F3F1EC] dark:border-white/[0.08]">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt=""
                          width={56}
                          height={64}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#9C9A94] dark:text-[#71717A]">
                          <ImageOff className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        state={{ returnTo }}
                        className="block truncate text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
                        {formatRupiah(product.price)}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <PublicationBadge status={product.publication_status} />
                        <AvailabilityBadge status={product.availability_status} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#EAE8E3] pt-3 dark:border-white/[0.08]">
                    <select
                      aria-label={`Ubah ketersediaan ${product.name}`}
                      value={product.availability_status}
                      disabled={!isOnline || quickUpdate.isPending}
                      onChange={(e) =>
                        requestAvailabilityChange(product, e.target.value as AvailabilityStatus)
                      }
                      className="h-9 rounded-[8px] border border-[#EAE8E3] bg-white px-2.5 text-xs font-medium text-[#18181B] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5]"
                    >
                      <option value="available">{t('availability.available')}</option>
                      <option value="reserved">{t('availability.reserved')}</option>
                      <option value="sold">{t('availability.sold')}</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        state={{ returnTo }}
                        className="inline-flex h-9 items-center rounded-[8px] border border-[#EAE8E3] bg-white px-3 text-xs font-medium text-[#18181B] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5]"
                      >
                        {t('common.edit')}
                      </Link>
                      {product.publication_status !== 'archived' && (
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => requestPublicationChange(product, 'archived')}
                          className="inline-flex h-9 items-center rounded-[8px] border border-[#EAE8E3] px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-white/[0.1] dark:text-red-400 dark:hover:bg-red-950/35 cursor-pointer"
                        >
                          {t('admin.archive')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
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

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmPendingAction}
        title={pendingAction?.title ?? ''}
        description={pendingAction?.description ?? ''}
        confirmLabel={pendingAction?.confirmLabel ?? 'Konfirmasi'}
        variant={pendingAction?.variant ?? 'primary'}
        isLoading={quickUpdate.isPending}
      />
    </div>
  );
}
