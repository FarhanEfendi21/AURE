import { useLanguage } from '@/hooks/language-context';

interface LanguageSwitchProps {
  className?: string;
}

export function LanguageSwitch({ className = '' }: LanguageSwitchProps) {
  const { locale, toggleLocale, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t('common.switchLanguage')}
      title={locale === 'id' ? 'Bahasa Indonesia → English' : 'English → Bahasa Indonesia'}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[11px] font-semibold tracking-wider text-[#111827] transition-colors duration-150 hover:bg-[#F3F4F6] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] dark:hover:border-white/20 cursor-pointer select-none ${className}`}
    >
      {locale.toUpperCase()}
    </button>
  );
}
