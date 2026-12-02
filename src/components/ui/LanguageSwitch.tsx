import { useLanguage } from '@/hooks/language-context';

interface LanguageSwitchProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function LanguageSwitch({ size = 'sm', className = '' }: LanguageSwitchProps) {
  const { locale, toggleLocale, t } = useLanguage();
  const sizeClass =
    size === 'md'
      ? 'min-h-[44px] min-w-[44px] h-[44px] w-[44px] text-xs border-[#8E8980] hover:border-[#59554E] dark:border-[#63636E] dark:hover:border-[#8E8E98]'
      : 'h-9 w-9 text-[11px] border-[#E5E7EB] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:hover:border-white/20';

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t('common.switchLanguage')}
      title={locale === 'id' ? 'Bahasa Indonesia → English' : 'English → Bahasa Indonesia'}
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-[10px] border bg-white font-semibold tracking-wider text-[#111827] transition-colors duration-150 hover:bg-[#F3F4F6] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] cursor-pointer select-none ${className}`}
    >
      {locale.toUpperCase()}
    </button>
  );
}
