import { createContext, useContext } from 'react';
import { translate, type Locale, type TranslationKey } from '@/lib/i18n/translations';

export interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Graceful default for isolated component tests rendered outside LanguageProvider
    return {
      locale: 'id',
      setLocale: () => {},
      toggleLocale: () => {},
      t: (key, vars) => translate('id', key, vars),
    };
  }
  return ctx;
}
