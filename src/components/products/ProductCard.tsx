import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import { formatRupiah, getCoverProductImage } from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { useLanguage } from '@/hooks/language-context';
import { AvailabilityBadge, ConditionBadge } from '@/components/ui/Badge';
import type { ProductWithRelations } from '@/types/database';

interface ProductCardProps {
  product: ProductWithRelations;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { t } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const cover = getCoverProductImage(product.product_images);
  const imageUrl = cover ? getPublicImageUrl(cover.storage_path) : '';
  const isSold = product.availability_status === 'sold';

  return (
    <article className="group flex flex-col overflow-hidden rounded-[12px] border border-[#EAE8E3] bg-white transition-[border-color,box-shadow] duration-150 hover:border-[#D4D1C9] hover:shadow-[0_4px_16px_rgba(24,24,27,0.04)] dark:border-white/[0.08] dark:bg-[#141418] dark:hover:border-white/20 dark:hover:shadow-none">
      <Link
        to={`/products/${product.slug}`}
        className="flex flex-1 flex-col focus-visible:outline-offset-[-2px]"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F1EC]">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={cover?.alt_text || `Foto ${product.name}`}
              width={480}
              height={600}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-opacity duration-150 ${
                isSold ? 'opacity-65 grayscale-[20%]' : 'group-hover:opacity-95'
              }`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#71717A]">
              <ImageOff className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-xs">{t('product.noPhoto')}</span>
            </div>
          )}

          <div className="absolute left-2.5 top-2.5">
            <AvailabilityBadge status={product.availability_status} className="backdrop-blur-xs" />
          </div>

          {product.is_featured && !isSold && (
            <span className="absolute right-2.5 top-2.5 rounded-[6px] bg-[#18181B]/90 px-2 py-0.5 text-[11px] font-medium text-white">
              {t('product.featuredBadge')}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div className="min-w-0 space-y-1">
            {(product.brand || product.category?.name) && (
              <p className="truncate text-xs text-[#667085] dark:text-[#A1A1AA]">
                {product.brand || product.category?.name}
                {product.size ? ` · ${product.size}` : ''}
              </p>
            )}
            <h3 className="line-clamp-2 text-sm sm:text-[15px] font-medium leading-snug text-[#111827] dark:text-[#F4F4F5] group-hover:underline decoration-[#D1D5DB] dark:decoration-white/30 underline-offset-4">
              {product.name}
            </h3>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F3F4F6] dark:border-white/[0.06]">
            <p className="text-sm sm:text-base font-medium text-[#111827] dark:text-[#F4F4F5] tabular-nums">
              {formatRupiah(product.price)}
            </p>
            <ConditionBadge condition={product.condition} />
          </div>
        </div>
      </Link>
    </article>
  );
}
