import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useTheme } from '@/hooks/theme-context';
import { usePublicCategories, usePublicProducts, useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import {
  formatRupiah,
  getAvailabilityLabel,
  getConditionLabel,
  getCoverProductImage,
} from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { ProductCard } from '@/components/products/ProductCard';
import type { CircularGalleryItem } from '@/components/ui/CircularGallery';
import { CircularGallerySkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { RealtimeClock } from '@/components/ui/RealtimeClock';

const CircularGallery = lazy(() =>
  import('@/components/ui/CircularGallery').then((m) => ({ default: m.CircularGallery })),
);

const MIN_GALLERY_SLOTS = 7;

function buildPlaceholderCardSvg(isDark: boolean, subtitle?: string): string {
  const bg = isDark ? '%2316161B' : '%23F3F1EC';
  const stroke = isDark ? 'rgba(255,255,255,0.08)' : '%23E4E0D8';
  const primary = isDark ? '%23E4E4E7' : '%233F3F46';
  const muted = isDark ? '%2371717A' : '%238C8880';
  const sub = subtitle
    ? `%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' letter-spacing='5' fill='${muted}'%3E${encodeURIComponent(subtitle)}%3C/text%3E`
    : '';
  return `data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='624' height='800' viewBox='0 0 624 800'%3E%3Crect width='624' height='800' fill='${bg}'/%3E%3Crect x='28' y='28' width='568' height='744' rx='12' fill='none' stroke='${stroke}' stroke-width='1.5'/%3E%3Ctext x='50%25' y='47%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='44' letter-spacing='8' fill='${primary}'%3EAURE%3C/text%3E${sub}%3C/svg%3E`;
}

export function HomePage() {
  const { locale, t } = useLanguage();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');

  useDocumentMeta({
    title: `${store.store_name} — CURATED PRELOVED GOODS`,
    description: store.short_description,
    canonicalPath: '/home',
  });

  const { data: categories = [], isLoading: categoriesLoading } = usePublicCategories();

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;

  const { data: featuredData } = usePublicProducts({
    featuredOnly: true,
    includeSold: store.show_sold_products,
    pageSize: 4,
    sort: 'newest',
  });

  const {
    data: latestData,
    isLoading: latestLoading,
    isError: latestError,
    error: latestErrObj,
    refetch: refetchLatest,
  } = usePublicProducts({
    categoryId: selectedCategoryId || undefined,
    includeSold: store.show_sold_products,
    pageSize: 8,
    sort: 'newest',
  });

  const featuredProducts = featuredData?.items ?? [];
  const latestProducts = useMemo(() => latestData?.items ?? [], [latestData?.items]);

  const galleryItems = useMemo<CircularGalleryItem[]>(() => {
    const noPhotoSvg = buildPlaceholderCardSvg(isDark);
    const comingSoonSvg = buildPlaceholderCardSvg(isDark, 'COMING SOON');

    const productItems: CircularGalleryItem[] = latestProducts.map((product) => {
      const cover = getCoverProductImage(product.product_images);
      const image = cover ? getPublicImageUrl(cover.storage_path) : noPhotoSvg;
      const metaParts = [
        formatRupiah(product.price),
        getConditionLabel(product.condition, locale),
        getAvailabilityLabel(product.availability_status, locale),
        product.size || null,
      ].filter(Boolean);
      return {
        image,
        text: product.name,
        description: metaParts.join(' · '),
        alt: cover?.alt_text || product.name,
        actionLabel: t('home.viewDetails'),
        onActionClick: () => navigate(`/products/${product.slug}`),
      };
    });

    if (productItems.length === 0 || productItems.length >= MIN_GALLERY_SLOTS) {
      return productItems;
    }

    const fillerCount = MIN_GALLERY_SLOTS - productItems.length;
    const placeholders: CircularGalleryItem[] = Array.from({ length: fillerCount }, (_, idx) => ({
      image: comingSoonSvg,
      text: '',
      alt: `AURE Coming Soon ${idx + 1}`,
      disabled: true,
    }));

    return [...productItems, ...placeholders];
  }, [latestProducts, isDark, locale, navigate, t]);

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div className="bg-[#FAF9F7] dark:bg-[#0B0B0D]">
      {/* Editorial Minimalist Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-14 pb-10 sm:px-6 sm:pt-20 sm:pb-12 lg:px-8">
        <div className="mx-auto max-w-2xl text-center animate-fade-up">
          <div className="flex flex-col items-center gap-2.5">
            <RealtimeClock />

            {/* Quiet Brand Eyebrow */}
            <p className="inline-flex items-center rounded-[6px] bg-[#EFECE6] px-3 py-1 text-[11px] font-medium tracking-[0.16em] uppercase text-[#6B6860] dark:bg-[#19191F] dark:text-[#A1A1AA]">
              {store.store_name} · CURATED PRELOVED GOODS
            </p>
          </div>

          {/* Expressive Lora Headline with Selective Italic Accent */}
          <h1 className="mt-6 font-display-serif text-4xl sm:text-5xl lg:text-[54px] font-normal leading-[1.14] tracking-[-0.02em] text-[#18181B] dark:text-[#F4F4F5]">
            {t('home.heroLine1')}{' '}
            <em className="font-display-italic italic font-normal tracking-normal pr-[0.04em] text-[#52525B] dark:text-[#A1A1AA]">
              {t('home.heroItalic')}
            </em>{' '}
            {t('home.heroLine2End')}
          </h1>

          {/* Elevated Minimal Search Control */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="mx-auto mt-8 flex max-w-md items-center rounded-[12px] border border-[#E7E5E0] bg-white p-1.5 shadow-[0_2px_12px_rgba(24,24,27,0.04)] transition-colors duration-150 focus-within:border-[#18181B] dark:border-white/[0.1] dark:bg-[#131317] dark:shadow-none dark:focus-within:border-white/30"
          >
            <label htmlFor="home-search-input" className="sr-only">
              {t('home.searchPlaceholder')}
            </label>
            <input
              id="home-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('home.searchPlaceholder')}
              autoComplete="off"
              className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-[#18181B] placeholder:text-[#9C9A94] focus:outline-none dark:text-[#F4F4F5] dark:placeholder:text-[#71717A]"
            />
            <button
              type="submit"
              aria-label={t('home.searchSubmit')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#18181B] text-white transition-[background-color,transform] duration-150 hover:bg-[#27272A] active:scale-[0.97] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white cursor-pointer"
            >
              <Search className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Centered Tactile Category Tabs */}
        {(categoriesLoading || categories.length > 0) && (
          <div
            role="tablist"
            aria-label={t('home.categoriesHeading')}
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            {categoriesLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="h-9 w-20 rounded-[8px] bg-[#EFECE6] dark:bg-[#18181E]"
                />
              ))
            ) : (
              <>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategoryId === ''}
                  onClick={() => handleSelectCategory('')}
                  className={`inline-flex h-9 items-center rounded-[8px] px-4 text-xs sm:text-sm font-medium transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                    selectedCategoryId === ''
                      ? 'border border-[#E7E5E0] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none'
                      : 'border border-transparent bg-[#EFECE6]/80 text-[#6B6860] hover:bg-[#E7E3DB] hover:text-[#18181B] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {t('home.allTab')}
                </button>
                {categories.map((cat) => {
                  const isActive = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`inline-flex h-9 items-center rounded-[8px] px-4 text-xs sm:text-sm font-medium transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                        isActive
                          ? 'border border-[#E7E5E0] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:shadow-none'
                          : 'border border-transparent bg-[#EFECE6]/80 text-[#6B6860] hover:bg-[#E7E3DB] hover:text-[#18181B] dark:bg-[#16161B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}
      </section>

      {/* Main Content Container */}
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 space-y-16">
        {/* Curated Featured Picks (shown on All tab when featured items exist) */}
        {selectedCategoryId === '' && featuredProducts.length > 0 && (
          <section aria-labelledby="featured-heading" className="space-y-6">
            <div className="flex items-end justify-between gap-4 border-b border-[#EAE8E3] pb-4 dark:border-white/[0.08]">
              <h2
                id="featured-heading"
                className="font-display-serif text-2xl sm:text-[28px] font-normal tracking-[-0.01em] text-[#18181B] dark:text-[#F4F4F5]"
              >
                {t('home.featuredPrefix')}{' '}
                <em className="font-display-italic italic font-normal tracking-normal text-[#6B6B73] dark:text-[#A1A1AA]">
                  {t('home.featuredItalic')}
                </em>
              </h2>
              <Link
                to="/products"
                className="text-xs sm:text-sm font-medium text-[#6B6B73] transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] shrink-0"
              >
                {t('home.viewAll')}
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {featuredProducts.map((product, idx) => (
                <ProductCard key={product.id} product={product} priority={idx < 2} />
              ))}
            </div>
          </section>
        )}

        {/* Collection Showcase (Live-Filtered by Category Tab) */}
        <section aria-labelledby="collection-heading" className="space-y-6">
          {(latestProducts.length > 0 || latestLoading) && (
            <div className="flex items-end justify-between gap-4 border-b border-[#EAE8E3] pb-4 dark:border-white/[0.08]">
              <h2
                id="collection-heading"
                className="font-display-serif text-2xl sm:text-[28px] font-normal tracking-[-0.01em] text-[#18181B] dark:text-[#F4F4F5]"
              >
                {activeCategory ? activeCategory.name : t('home.latestHeading')}
              </h2>
              <Link
                to={activeCategory ? `/categories/${activeCategory.slug}` : '/products'}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#6B6B73] transition-colors hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] shrink-0"
              >
                <span>{t('home.allCollections')}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </div>
          )}

          {latestLoading ? (
            <CircularGallerySkeleton />
          ) : latestError ? (
            <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#E2DFD9] bg-white/80 px-6 py-16 text-center dark:border-white/[0.1] dark:bg-[#121216]">
              <p className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {t('home.loadErrorTitle')}
              </p>
              <p className="mt-1 max-w-md text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA]">
                {latestErrObj instanceof Error ? latestErrObj.message : t('home.loadErrorDesc')}
              </p>
              <div className="mt-5">
                <Button size="sm" variant="secondary" onClick={() => void refetchLatest()}>
                  {t('common.retry')}
                </Button>
              </div>
            </div>
          ) : latestProducts.length === 0 ? (
            <div
              id="collection-heading"
              className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#E2DFD9] bg-white/80 px-6 py-20 text-center dark:border-white/[0.1] dark:bg-[#121216]"
            >
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                {activeCategory ? t('home.emptyCategoryTitle') : t('home.emptyTitle')}
              </p>
              {activeCategory ? (
                <button
                  type="button"
                  onClick={() => handleSelectCategory('')}
                  className="mt-2.5 text-xs font-medium text-[#18181B] underline underline-offset-4 hover:opacity-75 dark:text-[#F4F4F5] cursor-pointer"
                >
                  {t('home.clearCategoryFilter')}
                </button>
              ) : (
                <Link
                  to="/contact"
                  className="mt-2.5 text-xs font-medium text-[#18181B] underline underline-offset-4 hover:opacity-75 dark:text-[#F4F4F5]"
                >
                  {t('home.contactSeller')}
                </Link>
              )}
            </div>
          ) : (
            <Suspense fallback={<CircularGallerySkeleton />}>
              <CircularGallery
                items={galleryItems}
                bend={2.4}
                wave={0}
                textColor={isDark ? '#F4F4F5' : '#18181B'}
                cardBgColor="#F3F1EC"
                cardBorderColor={isDark ? '#2E2E36' : '#E2DFD7'}
                borderRadius={0.04}
                font='400 26px "Lora"'
                itemAspect={0.78}
                scrollEase={0.05}
                fadeEdges={0.12}
                shadow={isDark ? 0.35 : 0.14}
                autoScroll={latestProducts.length > 1 ? 0.35 : 0}
                pauseLabel={t('home.pauseGallery')}
                playLabel={t('home.playGallery')}
                aria-label={activeCategory ? activeCategory.name : t('home.latestHeading')}
                className="relative h-[440px] sm:h-[520px] lg:h-[560px] w-full"
                fallback={
                  <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {latestProducts.map((product, idx) => (
                      <ProductCard key={product.id} product={product} priority={idx < 4} />
                    ))}
                  </div>
                }
              />
            </Suspense>
          )}
        </section>
      </div>
    </div>
  );
}
