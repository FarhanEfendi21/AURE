import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/hooks/language-context';
import { Button } from '@/components/ui/Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, totalItems, onPageChange }: PaginationProps) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-5 dark:border-white/[0.08]"
    >
      <p className="text-xs sm:text-sm text-[#667085] dark:text-[#A1A1AA] tabular-nums">
        {t('pagination.summary', { page, totalPages, total: totalItems })}
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={t('pagination.prev')}
        >
          <span className="inline-flex items-center gap-1">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {t('pagination.prev')}
          </span>
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label={t('pagination.next')}
        >
          <span className="inline-flex items-center gap-1">
            {t('pagination.next')}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Button>
      </div>
    </nav>
  );
}
