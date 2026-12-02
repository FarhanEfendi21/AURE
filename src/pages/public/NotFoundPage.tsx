import { Link } from 'react-router-dom';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';

export function NotFoundPage() {
  const { t } = useLanguage();

  useDocumentMeta({
    title: `${t('notFound.title')} (404)`,
    description: t('notFound.body'),
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-medium text-[#667085] dark:text-[#A1A1AA] tabular-nums">404</p>
      <h1 className="mt-2 font-display-serif text-4xl font-normal text-[#111827] dark:text-[#F4F4F5]">
        {t('notFound.title')}
      </h1>
      <p className="mt-3 text-sm text-[#667085] dark:text-[#A1A1AA]">{t('notFound.body')}</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/products"
          className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#111827] px-5 text-sm font-medium text-white hover:bg-[#1F2937] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
        >
          {t('notFound.browse')}
        </Link>
        <Link
          to="/home"
          className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E5E7EB] px-5 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-[#16161B]"
        >
          {t('error.backHome')}
        </Link>
      </div>
    </div>
  );
}
