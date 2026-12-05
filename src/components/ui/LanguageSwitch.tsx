import { useLanguage } from '@/hooks/language-context';

interface LanguageSwitchProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function LanguageSwitch({ size = 'sm', className = '' }: LanguageSwitchProps) {
  const { locale, toggleLocale, t } = useLanguage();
  const sizeClass =
    size === 'md'
      ? 'min-h-[44px] min-w-[44px] h-[44px] w-[44px] border-0 bg-[#F1EEE8] text-xs text-[#18181B] hover:bg-[#E6E1D8] active:bg-[#DCD6CB] active:scale-[0.96] dark:bg-[#17171D] dark:text-[#F4F4F5] dark:hover:bg-[#22222A] dark:active:bg-[#2A2A34]'
      : 'h-9 w-9 border border-[#E5E7EB] bg-white text-[11px] text-[#111827] hover:border-[#D1D5DB] hover:bg-[#F3F4F6] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:border-white/20 dark:hover:bg-[#1E1E24]';

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t('common.switchLanguage')}
      title={locale === 'id' ? 'Bahasa Indonesia → English' : 'English → Bahasa Indonesia'}
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-[10px] font-semibold tracking-wider transition-[background-color,border-color,color,transform] duration-200 cursor-pointer select-none ${className}`}
    >
      {locale.toUpperCase()}
    </button>
  );
}
