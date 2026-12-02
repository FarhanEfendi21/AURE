import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useTheme } from '@/hooks/theme-context';
import { useLanguage } from '@/hooks/language-context';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import type { TranslationKey } from '@/lib/i18n/translations';

const SMOOTH_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

const NAV_ITEMS: Array<{
  to: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboard;
  end: boolean;
}> = [
  { to: '/admin', labelKey: 'admin.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', labelKey: 'admin.products', icon: Package, end: false },
  { to: '/admin/categories', labelKey: 'admin.categories', icon: FolderTree, end: false },
  { to: '/admin/settings', labelKey: 'admin.settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const { user, profile, signOut } = useAuth();
  const { t } = useLanguage();
  const { data: settings } = useStoreSettings();
  const navigate = useNavigate();

  const storeName = settings?.store_name ?? DEFAULT_STORE_SETTINGS.store_name;
  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    t('role.admin');

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      setSignOutConfirmOpen(false);
      toast.success(t('account.signedOut'));
      navigate('/admin/login', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setLoggingOut(false);
    }
  };

  const iconBtnClass =
    'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] transition-colors duration-150 hover:bg-[#F3F4F6] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] dark:hover:border-white/20 cursor-pointer';

  const primaryNavClass = (isCompact: boolean) => ({ isActive }: { isActive: boolean }) =>
    `flex h-11 items-center overflow-hidden rounded-[12px] text-sm transition-[background-color,color,border-color,box-shadow,width,padding] ${SMOOTH_EASE} ${
      isCompact ? 'mx-auto w-11 justify-center px-0' : 'w-full justify-start px-4'
    } ${
      isActive
        ? 'bg-white text-[#111827] font-medium border border-[#E5E7EB]/90 shadow-[0_1px_3px_rgba(17,24,39,0.06)] dark:bg-[#1A1A21] dark:text-[#F4F4F5] dark:border-white/[0.1] dark:shadow-none'
        : 'border border-transparent text-[#667085] hover:bg-black/[0.03] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-white/[0.04] dark:hover:text-[#F4F4F5]'
    }`;

  const labelRevealClass = (isCompact: boolean) =>
    `whitespace-nowrap overflow-hidden transition-[opacity,max-width,margin] ${SMOOTH_EASE} ${
      isCompact ? 'max-w-0 opacity-0 ml-0' : 'max-w-[160px] opacity-100 ml-3.5'
    }`;

  const renderProfileCard = (isCompact: boolean, onNavigate?: () => void) => (
    <Link
      to="/account"
      onClick={onNavigate}
      aria-label={t('nav.profileNamed', { name: displayName })}
      title={user?.email ? `${displayName} (${user.email})` : displayName}
      className={`group flex items-center overflow-hidden rounded-[12px] transition-[background-color,width,padding] ${SMOOTH_EASE} hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${
        isCompact ? 'mx-auto h-10 w-10 justify-center p-0' : 'w-full px-2 py-1.5'
      }`}
    >
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.05)] dark:border-white/[0.1] dark:bg-[#1A1A21] dark:text-[#F4F4F5]">
        <User className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#1A1A21]"
        />
      </div>

      <div
        className={`min-w-0 leading-tight overflow-hidden whitespace-nowrap transition-[opacity,max-width,margin] ${SMOOTH_EASE} ${
          isCompact ? 'max-w-0 opacity-0 ml-0' : 'max-w-[160px] opacity-100 ml-3'
        }`}
      >
        <p className="truncate font-display-serif text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
          {displayName}
        </p>
        <p className="mt-0.5 truncate text-xs text-[#667085] dark:text-[#A1A1AA]">
          {t('role.admin')}
        </p>
      </div>
    </Link>
  );

  const renderPrimaryNav = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="space-y-1.5">
      {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={isCompact ? t(labelKey) : undefined}
          aria-label={isCompact ? t(labelKey) : undefined}
          className={primaryNavClass(isCompact)}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <span className={labelRevealClass(isCompact)}>{t(labelKey)}</span>
        </NavLink>
      ))}
    </div>
  );

  const renderBottomActions = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="border-t border-[#E5E7EB]/80 dark:border-white/[0.08]">
      <div
        aria-hidden={isCompact || undefined}
        className={`grid transition-[grid-template-rows,opacity] ${SMOOTH_EASE} ${
          isCompact ? 'grid-rows-[0fr] opacity-0 pointer-events-none' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-5 pt-4 pb-3 space-y-2">
            <Link
              to="/home"
              tabIndex={isCompact ? -1 : undefined}
              onClick={onNavigate}
              className="flex items-center gap-2 py-0.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              <span>{t('admin.viewStorefront')}</span>
            </Link>
            {user?.email && (
              <p
                className="truncate text-[11px] text-[#71717A] dark:text-[#71717A]"
                title={user.email}
              >
                {user.email}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Icon Action Bar: Logout (+ Storefront when compact) + Language + Dark Mode */}
      <div
        className={`flex items-center border-t border-[#E5E7EB]/70 py-3 dark:border-white/[0.06] transition-[padding,gap] ${SMOOTH_EASE} ${
          isCompact ? 'flex-col justify-center gap-2 px-0' : 'justify-between gap-2 px-4'
        }`}
      >
        <div className={`flex items-center gap-2 ${isCompact ? 'flex-col' : ''}`}>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => setSignOutConfirmOpen(true)}
            aria-label={loggingOut ? t('account.signingOut') : t('admin.signOut')}
            title={loggingOut ? t('account.signingOut') : t('admin.signOut')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-red-600 transition-colors duration-150 hover:border-red-200 hover:bg-red-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#16161B] dark:text-red-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
          {isCompact && (
            <Link
              to="/home"
              onClick={onNavigate}
              aria-label={t('admin.viewStorefront')}
              title={t('admin.viewStorefront')}
              className={iconBtnClass}
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className={`flex items-center gap-2 ${isCompact ? 'flex-col' : ''}`}>
          <LanguageSwitch />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
            title={isDark ? t('common.lightMode') : t('common.darkMode')}
            aria-pressed={isDark}
            className={iconBtnClass}
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF9F7] text-[#18181B] dark:bg-[#0B0B0D] dark:text-[#F4F4F5] lg:flex-row">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[8px] focus:bg-[#111827] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white dark:focus:bg-[#F4F4F5] dark:focus:text-[#0B0B0D]"
      >
        {t('common.skipToAdmin')}
      </a>

      {/* Desktop Smooth Collapsible Side Navbar (matches PublicLayout structure) */}
      <aside
        aria-label="Admin navigation"
        className={`relative hidden lg:flex lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-[#EAECEF] lg:bg-[#F7F7F8] dark:lg:border-white/[0.08] dark:lg:bg-[#0F0F12] transition-[width] ${SMOOTH_EASE} ${
          collapsed ? 'lg:w-[84px]' : 'lg:w-64'
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          aria-expanded={!collapsed}
          title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          className="absolute -right-3.5 top-7 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-[#111827] text-white shadow-sm ring-2 ring-white transition-transform duration-150 hover:scale-105 active:scale-95 dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:ring-[#0B0B0D] cursor-pointer"
        >
          <ChevronLeft
            className={`h-3.5 w-3.5 transition-transform ${SMOOTH_EASE} ${
              collapsed ? 'rotate-180' : 'rotate-0'
            }`}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>

        <div
          className={`flex h-16 items-center overflow-hidden transition-[padding] ${SMOOTH_EASE} ${
            collapsed ? 'justify-center px-2' : 'justify-start px-5'
          }`}
        >
          <Link to="/admin" className="inline-flex items-center min-w-0">
            <BrandLogo storeName={storeName} size={collapsed ? 'xs' : 'md'} />
          </Link>
        </div>

        <div
          className={`pb-3 transition-[padding] ${SMOOTH_EASE} ${collapsed ? 'px-2' : 'px-4'}`}
        >
          {renderProfileCard(collapsed)}
        </div>

        <nav
          aria-label="Admin navigation"
          className={`flex-1 overflow-y-auto overflow-x-hidden pt-3 pb-4 transition-[padding] ${SMOOTH_EASE} ${
            collapsed ? 'px-2' : 'px-4'
          }`}
        >
          {renderPrimaryNav(collapsed)}
        </nav>

        {renderBottomActions(collapsed)}
      </aside>

      {/* Minimalist Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAE8E3]/80 bg-[#FAF9F7]/90 px-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0B0B0D]/90 lg:hidden">
        <Link to="/admin" className="inline-flex items-center min-w-0">
          <BrandLogo storeName={storeName} size="sm" />
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitch />
          <Link
            to="/home"
            aria-label={t('admin.viewStorefront')}
            title={t('admin.viewStorefront')}
            className={iconBtnClass}
          >
            <ExternalLink className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
            title={isDark ? t('common.lightMode') : t('common.darkMode')}
            aria-pressed={isDark}
            className={iconBtnClass}
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => setSignOutConfirmOpen(true)}
            aria-label={loggingOut ? t('account.signingOut') : t('admin.signOut')}
            title={loggingOut ? t('account.signingOut') : t('admin.signOut')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-red-600 transition-colors duration-150 hover:border-red-200 hover:bg-red-50 disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#16161B] dark:text-red-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner adminMode />

        <main
          id="admin-main-content"
          className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10"
        >
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Modern Minimalist Docked Mobile Bottom Navbar */}
      <nav
        aria-label="Admin bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EAE8E3] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0F0F12]/95 lg:hidden"
      >
        <div className="mx-auto flex h-16 max-w-lg items-center justify-around gap-1 px-2">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] px-1 transition-[background-color,color,transform] duration-150 active:scale-[0.96] ${
                  isActive
                    ? 'bg-[#EFECE6]/90 text-[#18181B] dark:bg-white/[0.09] dark:text-[#F4F4F5]'
                    : 'text-[#71717A] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={isActive ? 1.9 : 1.5}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate text-[10px] font-medium leading-none tracking-[0.01em]">
                    {t(labelKey)}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <ConfirmDialog
        open={signOutConfirmOpen}
        onClose={() => {
          if (!loggingOut) setSignOutConfirmOpen(false);
        }}
        onConfirm={() => void handleLogout()}
        title={t('account.signOutConfirmTitle')}
        description={t('account.signOutConfirmBody')}
        confirmLabel={t('account.signOutConfirmAction')}
        variant="danger"
        isLoading={loggingOut}
      />
    </div>
  );
}
