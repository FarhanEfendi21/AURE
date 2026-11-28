import { useState } from 'react';
import { Link, NavLink, Outlet, useMatch } from 'react-router-dom';
import {
  ChevronLeft,
  Home,
  Info,
  LayoutGrid,
  LogIn,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { useStoreSettings } from '@/hooks/useStoreData';
import { useAuth } from '@/features/auth/auth-context';
import { useTheme } from '@/hooks/theme-context';
import { useLanguage } from '@/hooks/language-context';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PwaInstallBanner, PwaInstallButton } from '@/components/ui/PwaInstallPrompt';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { getUserAvatarSeed } from '@/lib/avatar-seed';

const STORE_SLOGAN = 'CURATED PRELOVED GOODS';
const SMOOTH_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

export function PublicLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const isProductDetail = Boolean(useMatch('/products/:slug'));
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const { user, profile, isAdmin, isLoading: authLoading } = useAuth();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const displayName = user
    ? profile?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      t('role.member')
    : t('role.guest');

  const roleLabel = isAdmin ? t('role.admin') : user ? t('role.member') : t('role.visitor');

  const iconBtnClass =
    'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] transition-colors duration-150 hover:bg-[#F3F4F6] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] dark:hover:border-white/20 cursor-pointer';

  const iconNavClass = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border transition-colors duration-150 ${
      isActive
        ? 'border-[#111827] bg-[#111827] text-white dark:border-[#F4F4F5] dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
        : 'border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F3F4F6] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] dark:hover:border-white/20'
    }`;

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

  const renderPrimaryNav = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="space-y-1.5">
      <NavLink
        to="/"
        end
        onClick={onNavigate}
        title={isCompact ? t('nav.home') : undefined}
        aria-label={isCompact ? t('nav.home') : undefined}
        className={primaryNavClass(isCompact)}
      >
        <Home className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span className={labelRevealClass(isCompact)}>{t('nav.home')}</span>
      </NavLink>

      <NavLink
        to="/products"
        onClick={onNavigate}
        title={isCompact ? t('nav.collections') : undefined}
        aria-label={isCompact ? t('nav.collections') : undefined}
        className={primaryNavClass(isCompact)}
      >
        <LayoutGrid className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span className={labelRevealClass(isCompact)}>{t('nav.collections')}</span>
      </NavLink>

      <NavLink
        to="/about"
        onClick={onNavigate}
        title={isCompact ? t('nav.about') : undefined}
        aria-label={isCompact ? t('nav.about') : undefined}
        className={primaryNavClass(isCompact)}
      >
        <Info className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span className={labelRevealClass(isCompact)}>{t('nav.about')}</span>
      </NavLink>

      <NavLink
        to="/contact"
        onClick={onNavigate}
        title={isCompact ? t('nav.contact') : undefined}
        aria-label={isCompact ? t('nav.contact') : undefined}
        className={primaryNavClass(isCompact)}
      >
        <Mail className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span className={labelRevealClass(isCompact)}>{t('nav.contact')}</span>
      </NavLink>
    </div>
  );

  const renderProfileCard = (isCompact: boolean, onNavigate?: () => void) => (
    <Link
      to="/account"
      onClick={onNavigate}
      aria-label={t('nav.profileNamed', { name: displayName })}
      title={`${displayName} (${roleLabel})`}
      className={`group flex items-center overflow-hidden rounded-[12px] transition-[background-color,width,padding] ${SMOOTH_EASE} hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${
        isCompact ? 'mx-auto h-10 w-10 justify-center p-0' : 'w-full px-2 py-1.5'
      }`}
    >
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.05)] dark:border-white/[0.1] dark:bg-[#1A1A21] dark:text-[#F4F4F5]">
        {user ? (
          <UserAvatar
            seed={getUserAvatarSeed(user, displayName)}
            name={displayName}
            textSizeClass="text-sm"
            iconSizeClass="h-[18px] w-[18px]"
            className="rounded-[9px]"
          />
        ) : (
          <User className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        )}
        {user && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#1A1A21]"
          />
        )}
      </div>

      <div
        className={`min-w-0 leading-tight overflow-hidden whitespace-nowrap transition-[opacity,max-width,margin] ${SMOOTH_EASE} ${
          isCompact ? 'max-w-0 opacity-0 ml-0' : 'max-w-[160px] opacity-100 ml-3'
        }`}
      >
        <p className="truncate font-display-serif text-sm font-medium text-[#111827] dark:text-[#F4F4F5]">
          {displayName}
        </p>
        <p className="mt-0.5 truncate text-xs text-[#667085] dark:text-[#A1A1AA]">{roleLabel}</p>
      </div>
    </Link>
  );

  const renderBottomExploreAndActions = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="border-t border-[#E5E7EB]/80 dark:border-white/[0.08]">
      <div
        aria-hidden={isCompact || undefined}
        className={`grid transition-[grid-template-rows,opacity] ${SMOOTH_EASE} ${
          isCompact ? 'grid-rows-[0fr] opacity-0 pointer-events-none' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-5 pt-4 pb-3 space-y-2.5">
            <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#667085] dark:text-[#71717A]">
              {t('nav.explore')}
            </p>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link
                  to="/products?sort=newest"
                  tabIndex={isCompact ? -1 : undefined}
                  onClick={onNavigate}
                  className="block py-0.5 text-[#4B5563] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] transition-colors"
                >
                  {t('nav.newArrivals')}
                </Link>
              </li>
              <li>
                <Link
                  to="/products"
                  tabIndex={isCompact ? -1 : undefined}
                  onClick={onNavigate}
                  className="block py-0.5 text-[#4B5563] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] transition-colors"
                >
                  {t('nav.collections')}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Icon Action Bar: Auth + Language + Dark Mode */}
      <div
        className={`flex items-center border-t border-[#E5E7EB]/70 py-3 dark:border-white/[0.06] transition-[padding,gap] ${SMOOTH_EASE} ${
          isCompact ? 'flex-col justify-center gap-2 px-0' : 'justify-between gap-2 px-4'
        }`}
      >
        {!authLoading && !user ? (
          <NavLink
            to="/login"
            onClick={onNavigate}
            aria-label={t('nav.loginOrRegister')}
            title={t('nav.loginOrRegisterShort')}
            className={iconNavClass}
          >
            <LogIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </NavLink>
        ) : (
          !isCompact && <span aria-hidden="true" />
        )}

        <div className={`flex items-center gap-2 ${isCompact ? 'flex-col' : ''}`}>
          <PwaInstallButton iconOnly allowManualGuide={false} />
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
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[8px] focus:bg-[#111827] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white dark:focus:bg-[#F4F4F5] dark:focus:text-[#0B0B0D]"
      >
        {t('common.skipToMain')}
      </a>

      {/* Desktop Smooth Collapsible Side Navbar */}
      <aside
        aria-label={t('nav.collections')}
        className={`relative hidden lg:flex lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-[#EAECEF] lg:bg-[#F7F7F8] dark:lg:border-white/[0.08] dark:lg:bg-[#0F0F12] transition-[width] ${SMOOTH_EASE} ${
          collapsed ? 'lg:w-[84px]' : 'lg:w-64'
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          aria-expanded={!collapsed}
          className="absolute -right-3 top-6 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-[#111827] text-white shadow-xs transition-transform duration-150 hover:scale-105 active:scale-95 dark:bg-[#F4F4F5] dark:text-[#0B0B0D] cursor-pointer"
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
          className={`pt-5 pb-3 transition-[padding] ${SMOOTH_EASE} ${
            collapsed ? 'px-2 space-y-4' : 'px-4 space-y-4'
          }`}
        >
          <div
            className={`flex h-9 items-center overflow-hidden transition-[padding] ${SMOOTH_EASE} ${
              collapsed ? 'justify-center px-0' : 'justify-start px-2'
            }`}
          >
            <Link to="/" className="inline-flex items-center justify-center min-w-0">
              <BrandLogo storeName={store.store_name} size={collapsed ? 'xs' : 'sm'} />
            </Link>
          </div>

          {renderProfileCard(collapsed)}
        </div>

        <nav
          aria-label={t('nav.home')}
          className={`flex-1 overflow-y-auto overflow-x-hidden pt-3 pb-4 transition-[padding] ${SMOOTH_EASE} ${
            collapsed ? 'px-2' : 'px-4'
          }`}
        >
          {renderPrimaryNav(collapsed)}
        </nav>

        {renderBottomExploreAndActions(collapsed)}
      </aside>

      {/* Minimalist Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAE8E3]/80 bg-[#FAF9F7]/90 px-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0B0B0D]/90 lg:hidden">
        <Link to="/" className="inline-flex items-center min-w-0">
          <BrandLogo storeName={store.store_name} size="sm" />
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          <PwaInstallButton />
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
      </header>

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />

        {!isSupabaseConfigured && (
          <div
            role="status"
            className="border-b border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2 text-center text-xs text-[#667085] dark:border-white/[0.08] dark:bg-[#121216] dark:text-[#A1A1AA]"
          >
            {t('common.previewNotice')}
          </div>
        )}

        <main id="main-content" className="flex-1">
          <Outlet />
        </main>

        {/* Minimalist Footer with Centered Slogan */}
        <footer
          className={`border-t border-[#EAE8E3] bg-[#FAF9F7] dark:border-white/[0.08] dark:bg-[#0B0B0D] ${
            isProductDetail ? '' : 'pb-20 lg:pb-0'
          }`}
        >
          <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-10 text-center sm:px-6">
            <Link to="/" className="inline-flex items-center justify-center">
              <BrandLogo storeName={store.store_name} size="sm" />
            </Link>

            <p className="mt-2.5 text-xs sm:text-[13px] font-medium tracking-[0.2em] uppercase text-[#667085] dark:text-[#A1A1AA]">
              {STORE_SLOGAN}
            </p>

            <nav
              aria-label="Footer"
              className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#667085] dark:text-[#A1A1AA]"
            >
              <Link
                to="/products"
                className="hover:text-[#111827] dark:hover:text-[#F4F4F5] transition-colors"
              >
                {t('nav.collections')}
              </Link>
              <Link
                to="/about"
                className="hover:text-[#111827] dark:hover:text-[#F4F4F5] transition-colors"
              >
                {t('nav.about')}
              </Link>
              <Link
                to="/contact"
                className="hover:text-[#111827] dark:hover:text-[#F4F4F5] transition-colors"
              >
                {t('nav.contact')}
              </Link>
              {store.instagram_url && (
                <a
                  href={store.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#111827] dark:hover:text-[#F4F4F5] transition-colors"
                >
                  Instagram
                </a>
              )}
              {store.tiktok_url && (
                <a
                  href={store.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#111827] dark:hover:text-[#F4F4F5] transition-colors"
                >
                  TikTok
                </a>
              )}
            </nav>

            <p className="mt-6 text-xs text-[#98A2B3] dark:text-[#71717A]">
              © {new Date().getFullYear()} {store.store_name}
            </p>
          </div>
        </footer>
      </div>

      <PwaInstallBanner hidden={isProductDetail} />

      {/* Modern Minimalist Docked Mobile Bottom Navbar (hidden on product detail to keep sticky WhatsApp CTA clear) */}
      {!isProductDetail && (
        <nav
          aria-label={t('nav.mobileNav')}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EAE8E3] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0F0F12]/95 lg:hidden"
        >
          <div className="mx-auto flex h-16 max-w-lg items-center justify-around gap-1 px-2">
            {[
              { to: '/', label: t('nav.home'), icon: Home, end: true },
              { to: '/products', label: t('nav.collections'), icon: LayoutGrid, end: false },
              { to: '/about', label: t('nav.about'), icon: Info, end: true },
              { to: '/contact', label: t('nav.contact'), icon: Mail, end: true },
            ].map(({ to, label, icon: Icon, end }) => (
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
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}

            <NavLink
              to={user ? '/account' : '/login'}
              aria-label={user ? t('nav.profileNamed', { name: displayName }) : t('nav.loginOrRegister')}
              className={({ isActive }) =>
                `relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] px-1 transition-[background-color,color,transform] duration-150 active:scale-[0.96] ${
                  isActive
                    ? 'bg-[#EFECE6]/90 text-[#18181B] dark:bg-white/[0.09] dark:text-[#F4F4F5]'
                    : 'text-[#71717A] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative inline-flex">
                    {user ? (
                      <User
                        className="h-[18px] w-[18px] shrink-0"
                        strokeWidth={isActive ? 1.9 : 1.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <LogIn
                        className="h-[18px] w-[18px] shrink-0"
                        strokeWidth={isActive ? 1.9 : 1.5}
                        aria-hidden="true"
                      />
                    )}
                    {user && (
                      <span
                        aria-hidden="true"
                        className={`absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ${
                          isActive
                            ? 'ring-[#EFECE6] dark:ring-[#1E1E24]'
                            : 'ring-white dark:ring-[#0F0F12]'
                        }`}
                      />
                    )}
                  </span>
                  <span className="max-w-full truncate text-[10px] font-medium leading-none tracking-[0.01em]">
                    {user ? t('nav.account') : t('auth.signIn')}
                  </span>
                </>
              )}
            </NavLink>
          </div>
        </nav>
      )}
    </div>
  );
}
