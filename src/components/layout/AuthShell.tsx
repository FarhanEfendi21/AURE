import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, Sun, WifiOff } from 'lucide-react';
import { useStoreSettings } from '@/hooks/useStoreData';
import { useTheme } from '@/hooks/theme-context';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#111827] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-sm text-[#667085] transition-colors hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('common.back')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
            title={isDark ? t('common.lightMode') : t('common.darkMode')}
            aria-pressed={isDark}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-4 sm:px-6">
        <div className="w-full max-w-[420px] space-y-6 animate-fade-up">
          <div className="flex flex-col items-center text-center space-y-3">
            <Link to="/" className="inline-flex items-center justify-center">
              <BrandLogo storeName={store.store_name} />
            </Link>
            <div className="space-y-1">
              <h1 className="font-display-serif text-2xl sm:text-[28px] font-normal tracking-[-0.01em] text-[#111827] dark:text-[#F4F4F5]">
                {title}
              </h1>
              <p className="text-sm text-[#667085] dark:text-[#A1A1AA]">{subtitle}</p>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#121216]">
            {!isSupabaseConfigured && (
              <div
                role="alert"
                className="mb-4 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
              >
                {t('auth.supabaseNotConfigured')}
              </div>
            )}

            {!isOnline && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('auth.offlineNotice')}</span>
              </div>
            )}

            {children}
          </div>

          {footer && (
            <div className="text-center text-sm text-[#667085] dark:text-[#A1A1AA]">{footer}</div>
          )}
        </div>
      </main>
    </div>
  );
}
