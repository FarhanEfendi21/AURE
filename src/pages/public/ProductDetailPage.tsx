import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Loader2,
  LogIn,
  MessageCircle,
  PackageX,
  Share2,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { usePublicProductBySlug, useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import {
  buildWhatsAppProductUrl,
  formatDateJakarta,
  formatRupiah,
  getCanonicalOrigin,
  getConditionDescription,
  getConditionLabel,
  getCoverProductImage,
} from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { ProductGallery } from '@/components/products/ProductGallery';
import { AvailabilityBadge, ConditionBadge } from '@/components/ui/Badge';
import { ProductDetailSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

export function ProductDetailPage() {
  const { locale, t } = useLanguage();
  const { session, isLoading: authLoading } = useAuth();
  const { slug = '' } = useParams();
  const isOnline = useOnlineStatus();
  const [copied, setCopied] = useState(false);

  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const { data: product, isLoading, isError, error, refetch } = usePublicProductBySlug(slug);
  const coverImage = product ? getCoverProductImage(product.product_images) : null;
  const coverImageUrl = coverImage ? getPublicImageUrl(coverImage.storage_path) : undefined;

  useDocumentMeta({
    title: product
      ? `${product.name} (${formatRupiah(product.price)}) — ${store.store_name}`
      : `${t('nav.collections')} — ${store.store_name}`,
    description: product
      ? `${product.name} · ${getConditionLabel(product.condition, locale)} · ${formatRupiah(product.price)}. ${product.description.slice(0, 140)}`
      : store.short_description,
    canonicalPath: `/products/${slug}`,
    imageUrl: coverImageUrl || undefined,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <ProductDetailSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<AlertCircle className="h-5 w-5" aria-hidden="true" />}
          title={t('detail.loadErrorTitle')}
          description={error instanceof Error ? error.message : t('detail.loadErrorDesc')}
          action={<Button onClick={() => void refetch()}>{t('common.retry')}</Button>}
        />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<PackageX className="h-5 w-5" aria-hidden="true" />}
          title={t('detail.notAvailableTitle')}
          description={t('detail.notAvailableDesc')}
          action={
            <Link
              to="/products"
              className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#111827] px-5 text-sm font-medium text-white hover:bg-[#1F2937] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              {t('detail.backToCollections')}
            </Link>
          }
        />
      </div>
    );
  }

  const isAuthenticated = Boolean(session);
  const loginRedirectUrl = `/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`;
  const productUrl = `${getCanonicalOrigin()}/products/${product.slug}`;
  // Only expose seller wa.me link after verifying the user is signed in
  const whatsappUrl = isAuthenticated
    ? buildWhatsAppProductUrl({
        whatsappNumber: store.whatsapp_number,
        productName: product.name,
        price: product.price,
        productUrl,
        availabilityStatus: product.availability_status,
        locale,
      })
    : '';

  const handleShare = async () => {
    const sharePayload = {
      title: `${product.name} — ${store.store_name}`,
      text: `${product.name} (${formatRupiah(product.price)})`,
      url: productUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(sharePayload);
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(productUrl);
      setCopied(true);
      toast.success(t('detail.copySuccess'));
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(t('detail.copyError'));
    }
  };

  const isSold = product.availability_status === 'sold';
  const isReserved = product.availability_status === 'reserved';

  const ctaLabel = isSold
    ? t('detail.ctaSold')
    : isReserved
      ? t('detail.ctaReserved')
      : t('detail.ctaAvailable');

  const specs = [
    { label: t('detail.specCategory'), value: product.category?.name },
    { label: t('detail.specBrand'), value: product.brand },
    { label: t('detail.specSize'), value: product.size },
    { label: t('detail.specColor'), value: product.color },
    { label: t('detail.specMaterial'), value: product.material },
    {
      label: t('detail.specPublished'),
      value: formatDateJakarta(product.published_at ?? product.created_at, false, locale),
    },
  ].filter((item) => Boolean(item.value));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-8 lg:pb-12">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-[#667085] dark:text-[#A1A1AA]"
      >
        <Link to="/home" className="hover:text-[#111827] dark:hover:text-[#F4F4F5]">
          {t('nav.home')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link to="/products" className="hover:text-[#111827] dark:hover:text-[#F4F4F5]">
          {t('nav.collections')}
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <Link
              to={`/categories/${product.category.slug}`}
              className="hover:text-[#111827] dark:hover:text-[#F4F4F5]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span
          className="truncate max-w-[200px] sm:max-w-xs font-medium text-[#111827] dark:text-[#F4F4F5]"
          aria-current="page"
        >
          {product.name}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <ProductGallery images={product.product_images} productName={product.name} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3 border-b border-[#E5E7EB] pb-5 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <AvailabilityBadge status={product.availability_status} />
                <ConditionBadge condition={product.condition} />
              </div>

              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label={t('detail.share')}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <span>{t('detail.copied')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('detail.share')}</span>
                  </>
                )}
              </button>
            </div>

            {product.brand && (
              <p className="text-xs font-medium text-[#667085] dark:text-[#A1A1AA]">
                {product.brand}
              </p>
            )}

            <h1 className="font-display-serif text-2xl sm:text-3xl font-medium tracking-[-0.01em] text-[#111827] dark:text-[#F4F4F5]">
              {product.name}
            </h1>

            <p className="text-2xl sm:text-3xl font-semibold text-[#111827] dark:text-[#F4F4F5] tabular-nums">
              {formatRupiah(product.price)}
            </p>

            {!isOnline && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('detail.offlineNote')}</span>
              </p>
            )}
          </div>

          <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1 dark:border-white/[0.08] dark:bg-[#141418]">
            <p className="text-xs font-medium text-[#667085] dark:text-[#A1A1AA]">
              {t('detail.conditionLabel', { condition: getConditionLabel(product.condition, locale) })}
            </p>
            <p className="text-sm text-[#374151] dark:text-[#D4D4D8]">
              {getConditionDescription(product.condition, locale)}
            </p>
          </div>

          {isReserved && (
            <div className="rounded-[12px] border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
              {t('detail.reservedNotice')}
            </div>
          )}

          {isSold && (
            <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F3F4F6] p-4 text-sm text-[#374151] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#A1A1AA]">
              {t('detail.soldNotice')}
            </div>
          )}

          <div className="hidden lg:block space-y-2.5">
            {authLoading ? (
              <div
                aria-busy="true"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] px-5 text-sm font-medium text-[#71717A] dark:border-white/[0.08] dark:bg-[#141418] dark:text-[#A1A1AA]"
              >
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t('common.loading')}</span>
              </div>
            ) : !isAuthenticated ? (
              <>
                <Link
                  to={loginRedirectUrl}
                  className="flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] bg-[#18181B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                >
                  <LogIn className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  <span>{t('detail.waLoginCta')}</span>
                </Link>
                <p className="text-center text-xs text-[#667085] dark:text-[#A1A1AA]">
                  {t('detail.waLoginHint')}
                </p>
              </>
            ) : (
              <>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] px-5 text-sm font-medium transition-colors ${
                      isSold
                        ? 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22]'
                        : 'bg-[#15803D] text-white hover:bg-[#166534]'
                    }`}
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    <span>{ctaLabel}</span>
                  </a>
                ) : (
                  <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-center text-xs text-[#667085] dark:border-white/[0.08] dark:bg-[#141418] dark:text-[#A1A1AA]">
                    {t('detail.waNotConfigured')}{' '}
                    <Link to="/contact" className="font-medium text-[#111827] dark:text-[#F4F4F5] underline">
                      {t('nav.contact')}
                    </Link>
                    .
                  </div>
                )}
                <p className="text-center text-xs text-[#667085] dark:text-[#A1A1AA]">
                  {t('detail.waHint')}
                </p>
              </>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
              {t('detail.description')}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#374151] dark:text-[#D4D4D8] break-words">
              {product.description}
            </p>
          </div>

          {product.measurements && (
            <div className="space-y-2">
              <h2 className="text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
                {t('detail.measurements')}
              </h2>
              <p className="whitespace-pre-line rounded-[12px] border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-sm text-[#374151] dark:border-white/[0.08] dark:bg-[#141418] dark:text-[#D4D4D8]">
                {product.measurements}
              </p>
            </div>
          )}

          {specs.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
                {t('detail.specifications')}
              </h2>
              <dl className="divide-y divide-[#F3F4F6] rounded-[12px] border border-[#E5E7EB] bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#141418]">
                {specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-3 gap-2 px-4 py-2.5 text-sm">
                    <dt className="text-[#667085] dark:text-[#A1A1AA]">{spec.label}</dt>
                    <dd className="col-span-2 font-medium text-[#111827] dark:text-[#F4F4F5] break-words">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-sm px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/[0.08] dark:bg-[#0B0B0D]/95 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-[#667085] dark:text-[#A1A1AA]">{product.name}</p>
            <p className="text-base font-semibold text-[#111827] dark:text-[#F4F4F5] tabular-nums">
              {formatRupiah(product.price)}
            </p>
          </div>

          {authLoading ? (
            <span
              aria-busy="true"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] px-4 text-sm text-[#71717A] dark:border-white/[0.08] dark:bg-[#141418] dark:text-[#A1A1AA]"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            </span>
          ) : !isAuthenticated ? (
            <Link
              to={loginRedirectUrl}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white transition-colors hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              <span>{t('detail.waLoginMobileCta')}</span>
            </Link>
          ) : whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-medium transition-colors ${
                isSold
                  ? 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5]'
                  : 'bg-[#15803D] text-white hover:bg-[#166534]'
              }`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>
                {isSold
                  ? t('detail.ctaMobileSold')
                  : isReserved
                    ? t('detail.ctaMobileReserved')
                    : t('detail.ctaMobileAvailable')}
              </span>
            </a>
          ) : (
            <Link
              to="/contact"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] px-4 text-sm font-medium text-[#111827] dark:border-white/[0.1] dark:text-[#F4F4F5]"
            >
              {t('nav.contact')}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
