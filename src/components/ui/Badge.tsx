import { useLanguage } from '@/hooks/language-context';
import {
  getAvailabilityLabel,
  getConditionLabel,
  getPublicationLabel,
} from '@/lib/formatters';
import type {
  AvailabilityStatus,
  ProductCondition,
  PublicationStatus,
} from '@/types/database';

const availabilityStyles: Record<AvailabilityStatus, { bg: string; dot: string }> = {
  available: {
    bg: 'bg-emerald-50/95 text-emerald-800 border-emerald-200 dark:bg-emerald-950/85 dark:text-emerald-300 dark:border-emerald-800/70',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  reserved: {
    bg: 'bg-amber-50/95 text-amber-900 border-amber-200 dark:bg-amber-950/85 dark:text-amber-300 dark:border-amber-800/70',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  sold: {
    bg: 'bg-[#F3F4F6]/95 text-[#374151] border-[#D1D5DB] dark:bg-[#1E1E24]/95 dark:text-[#A1A1AA] dark:border-white/10',
    dot: 'bg-[#6B7280] dark:bg-[#71717A]',
  },
};

export function AvailabilityBadge({
  status,
  className = '',
}: {
  status: AvailabilityStatus;
  className?: string;
}) {
  const { locale } = useLanguage();
  const style = availabilityStyles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap ${style.bg} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      <span>{getAvailabilityLabel(status, locale)}</span>
    </span>
  );
}

const conditionStyles: Record<ProductCondition, string> = {
  like_new:
    'bg-[#F8FAFC] text-[#111827] border-[#E5E7EB] dark:bg-[#1C1C22] dark:text-[#F4F4F5] dark:border-white/[0.1]',
  good: 'bg-[#F8FAFC] text-[#374151] border-[#E5E7EB] dark:bg-[#1C1C22] dark:text-[#D4D4D8] dark:border-white/[0.1]',
  fair: 'bg-orange-50/70 text-orange-900 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60',
};

export function ConditionBadge({
  condition,
  className = '',
}: {
  condition: ProductCondition;
  className?: string;
}) {
  const { locale } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap ${conditionStyles[condition]} ${className}`}
    >
      {getConditionLabel(condition, locale)}
    </span>
  );
}

const publicationStyles: Record<PublicationStatus, string> = {
  published:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60',
  draft:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1E1E24] dark:text-[#D4D4D8] dark:border-white/10',
  archived:
    'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-[#18181C] dark:text-[#A1A1AA] dark:border-white/10',
};

export function PublicationBadge({
  status,
  className = '',
}: {
  status: PublicationStatus;
  className?: string;
}) {
  const { locale } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap ${publicationStyles[status]} ${className}`}
    >
      {getPublicationLabel(status, locale)}
    </span>
  );
}
