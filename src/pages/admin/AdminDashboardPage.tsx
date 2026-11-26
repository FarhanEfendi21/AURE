import { Link } from 'react-router-dom';
import {
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  FolderTree,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useAdminDashboardStats, useAdminProducts } from '@/hooks/useStoreData';
import { formatDateJakarta, formatRupiah } from '@/lib/formatters';
import { AvailabilityBadge, PublicationBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export function AdminDashboardPage() {
  const { locale, t } = useLanguage();
  useDocumentMeta({
    title: `${t('admin.dashboard')} — AURE`,
    description: t('admin.dashboardSubtitle'),
  });

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrObj,
    refetch: refetchStats,
  } = useAdminDashboardStats();

  const { data: recentData, isLoading: recentLoading } = useAdminProducts({
    sort: 'updated_desc',
    page: 1,
    pageSize: 5,
  });

  const metricCards = [
    {
      label: t('publication.published'),
      value: stats?.published_count ?? 0,
      icon: CheckCircle2,
      hint: locale === 'en' ? 'Visible on public storefront' : 'Tampil di storefront publik',
    },
    {
      label: t('publication.draft'),
      value: stats?.draft_count ?? 0,
      icon: FileEdit,
      hint: locale === 'en' ? 'Hidden from visitors' : 'Belum tampil di publik',
    },
    {
      label: t('availability.reserved'),
      value: stats?.reserved_count ?? 0,
      icon: Clock,
      hint: locale === 'en' ? 'Published items on hold' : 'Produk publik sedang ditahan',
    },
    {
      label: t('availability.sold'),
      value: stats?.sold_count ?? 0,
      icon: ShoppingBag,
      hint: locale === 'en' ? 'Published items sold' : 'Produk publik sudah terjual',
    },
    {
      label: t('publication.archived'),
      value: stats?.archived_count ?? 0,
      icon: Archive,
      hint: locale === 'en' ? 'Hidden from collection' : 'Disembunyikan dari koleksi',
    },
    {
      label: t('admin.categories'),
      value: stats?.active_categories ?? 0,
      icon: FolderTree,
      hint: locale === 'en' ? 'Active public filters' : 'Tersedia untuk filter publik',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {t('admin.dashboard')}
          </h1>
          <p className="mt-1 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
            {t('admin.dashboardSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/products/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.addProduct')}</span>
          </Link>
          <Link
            to="/admin/categories"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#EAE8E3] bg-white px-4 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors"
          >
            <FolderTree className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.categories')}</span>
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#EAE8E3] bg-white px-4 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.settings')}</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      {statsError ? (
        <EmptyState
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          title="Gagal memuat statistik dashboard"
          description={
            statsErrObj instanceof Error
              ? statsErrObj.message
              : 'Pastikan koneksi stabil dan fungsi database telah dimigrasi.'
          }
          action={
            <Button variant="secondary" onClick={() => void refetchStats()}>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Muat Ulang
              </span>
            </Button>
          }
        />
      ) : (
        <section
          aria-label="Ringkasan statistik produk"
          className="grid grid-cols-2 gap-3.5 sm:grid-cols-3"
        >
          {metricCards.map(({ label, value, icon: Icon, hint }) => (
            <div
              key={label}
              className="rounded-[14px] border border-[#EAE8E3] bg-white p-4 sm:p-5 space-y-2 dark:border-white/[0.08] dark:bg-[#141418]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#6B6B73] dark:text-[#A1A1AA]">{label}</p>
                <Icon
                  className="h-4 w-4 text-[#71717A] dark:text-[#71717A] shrink-0"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </div>
              {statsLoading ? (
                <div className="h-8 w-16 animate-pulse rounded bg-[#EFECE6] dark:bg-[#1E1E24]" />
              ) : (
                <p className="text-2xl sm:text-3xl font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
                  {value}
                </p>
              )}
              <p className="text-[11px] text-[#71717A] dark:text-[#71717A]">{hint}</p>
            </div>
          ))}
        </section>
      )}

      {/* Recent Products */}
      <section
        aria-labelledby="recent-products-heading"
        className="overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-white dark:border-white/[0.08] dark:bg-[#141418]"
      >
        <div className="flex items-center justify-between border-b border-[#EAE8E3] px-5 py-4 dark:border-white/[0.08]">
          <h2
            id="recent-products-heading"
            className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]"
          >
            {t('admin.recentUpdates')}
          </h2>
          <Link
            to="/admin/products"
            className="text-xs font-medium text-[#18181B] hover:underline underline-offset-4 dark:text-[#F4F4F5]"
          >
            {t('admin.manageAll')}
          </Link>
        </div>

        {recentLoading ? (
          <div className="divide-y divide-[#EAE8E3] p-5 space-y-3 dark:divide-white/[0.06]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded bg-[#FAF9F7] dark:bg-[#1A1A20]"
              />
            ))}
          </div>
        ) : !recentData || recentData.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Package className="h-5 w-5" aria-hidden="true" />}
              title="Belum ada produk"
              description="Tambahkan produk pertama untuk mulai menampilkan katalog di storefront."
              action={
                <Link
                  to="/admin/products/new"
                  className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
                >
                  Tambah Produk Pertama
                </Link>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#EAE8E3] dark:divide-white/[0.06]">
            {recentData.items.map((product) => (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF9F7] dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/admin/products/${product.id}/edit`}
                    className="block truncate text-sm font-medium text-[#18181B] hover:underline dark:text-[#F4F4F5]"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#6B6B73] dark:text-[#A1A1AA] tabular-nums">
                    {formatRupiah(product.price)} ·{' '}
                    {formatDateJakarta(product.updated_at, true, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PublicationBadge status={product.publication_status} />
                  <AvailabilityBadge status={product.availability_status} />
                  <Link
                    to={`/admin/products/${product.id}/edit`}
                    className="rounded-[8px] border border-[#EAE8E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229] transition-colors"
                  >
                    {t('common.edit')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
