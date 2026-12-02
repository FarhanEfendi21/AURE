import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronDown,
  ChevronRight,
  KeyRound,
  Loader2,
  LogOut,
  Pencil,
  ShieldCheck,
  Shuffle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { updateMyAvatarSeed, updateMyProfile } from '@/services/auth.service';
import { formatDateJakarta } from '@/lib/formatters';
import { customerProfileSchema, type CustomerProfileValues } from '@/lib/validators/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { createRandomAvatarSeed, getUserAvatarSeed } from '@/lib/avatar-seed';

export function AccountPage() {
  const { locale, t } = useLanguage();
  const { session, user, profile, isAdmin, mfaRequired, isLoading, signOut, refreshProfile } =
    useAuth();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;
  const [nameDropdownOpen, setNameDropdownOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [optimisticAvatarSeed, setOptimisticAvatarSeed] = useState<string | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  useDocumentMeta({
    title: `${t('account.title')} — ${store.store_name}`,
    description: `${t('account.title')} — ${store.store_name}`,
    canonicalPath: '/account',
  });

  const fallbackName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CustomerProfileValues>({
    resolver: zodResolver(customerProfileSchema),
    defaultValues: {
      full_name: '',
      confirm_full_name: '',
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-[#667085] dark:text-[#A1A1AA]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>{t('account.loading')}</span>
      </div>
    );
  }

  if (!session || !user) {
    return <Navigate to={loggingOut ? '/home' : '/login'} replace />;
  }

  const toggleNameDropdown = () => {
    setNameDropdownOpen((prev) => {
      if (prev) {
        reset({ full_name: '', confirm_full_name: '' });
      }
      return !prev;
    });
  };

  const onSubmit = async (values: CustomerProfileValues) => {
    try {
      await updateMyProfile(user.id, { full_name: values.full_name });
      await refreshProfile();
      reset({ full_name: '', confirm_full_name: '' });
      setNameDropdownOpen(false);
      toast.success(t('account.profileUpdated'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      setSignOutConfirmOpen(false);
      toast.success(t('account.signedOut'));
      navigate('/home', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
      setLoggingOut(false);
    }
  };

  const savedAvatarSeed = getUserAvatarSeed(user, fallbackName);
  const activeAvatarSeed = optimisticAvatarSeed ?? savedAvatarSeed;

  const handleRandomizeAvatar = async () => {
    const nextSeed = createRandomAvatarSeed();
    setOptimisticAvatarSeed(nextSeed);
    setSavingAvatar(true);
    try {
      await updateMyAvatarSeed(nextSeed);
      toast.success(t('account.avatarUpdated'));
    } catch (err) {
      setOptimisticAvatarSeed(null);
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setSavingAvatar(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16 space-y-8">
      <header className="flex flex-col items-center text-center space-y-3">
        <div className="relative">
          <div className="h-20 w-20 overflow-hidden rounded-full border border-[#EAE8E3] bg-[#F3F1EC] shadow-[0_1px_3px_rgba(24,24,27,0.05)] dark:border-white/[0.12] dark:bg-[#1A1A21] dark:shadow-none">
            <UserAvatar
              seed={activeAvatarSeed}
              name={fallbackName}
              alt={t('account.avatarAlt', { name: fallbackName || t('account.title') })}
              textSizeClass="text-2xl"
              iconSizeClass="h-6 w-6"
            />
          </div>
          <button
            type="button"
            disabled={!isOnline || savingAvatar}
            onClick={() => void handleRandomizeAvatar()}
            aria-label={t('account.randomizeAvatar')}
            title={t('account.randomizeAvatar')}
            className="absolute -bottom-0.5 -right-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE8E3] bg-white text-[#18181B] shadow-[0_2px_6px_rgba(24,24,27,0.08)] transition-[background-color,transform] duration-150 hover:bg-[#FAF9F7] active:scale-95 disabled:opacity-50 dark:border-white/[0.14] dark:bg-[#19191F] dark:text-[#F4F4F5] dark:hover:bg-[#23232B] cursor-pointer"
          >
            {savingAvatar ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="w-full max-w-full space-y-1.5">
          <h1 className="font-display-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5] break-words">
            {fallbackName || t('account.title')}
          </h1>
          <div className="flex flex-col items-center gap-0.5 text-sm text-[#6B6B73] dark:text-[#A1A1AA] sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-2">
            <span className="max-w-full break-all">{user.email}</span>
            <span
              aria-hidden="true"
              className="hidden text-[#C8C4BC] dark:text-white/25 sm:inline"
            >
              ·
            </span>
            <span className="text-xs text-[#8C8880] dark:text-[#71717A] tabular-nums sm:text-sm sm:text-inherit">
              {t('account.joined', {
                date: formatDateJakarta(profile?.created_at ?? user.created_at, false, locale),
              })}
            </span>
          </div>
        </div>
      </header>

      <div className="overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-white divide-y divide-[#EAE8E3] dark:border-white/[0.08] dark:bg-[#141418] dark:divide-white/[0.08]">
        {(isAdmin || mfaRequired) && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F7]/70 px-5 py-4 sm:px-6 dark:bg-white/[0.02]">
            <div className="flex items-center gap-2.5 text-sm">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#18181B] dark:text-[#F4F4F5]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {isAdmin ? t('account.adminBanner') : t('account.adminBannerMfa')}
              </span>
            </div>
            <Link
              to="/admin"
              className="inline-flex h-9 items-center rounded-[8px] bg-[#18181B] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              {isAdmin ? t('account.openAdmin') : t('account.verifyAdmin')}
            </Link>
          </div>
        )}

        <div>
          <button
            type="button"
            aria-expanded={nameDropdownOpen}
            aria-controls="change-name-panel"
            onClick={toggleNameDropdown}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 text-sm text-[#18181B] transition-colors hover:bg-[#FAF9F7] dark:text-[#F4F4F5] dark:hover:bg-white/[0.03] cursor-pointer"
          >
            <span className="inline-flex items-center gap-3 font-medium">
              <Pencil
                className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>{t('account.changeName')}</span>
            </span>
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="truncate max-w-[160px] text-xs text-[#71717A] dark:text-[#A1A1AA]">
                {fallbackName}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#9C9A94] dark:text-[#71717A] transition-transform duration-200 ${nameDropdownOpen ? 'rotate-180' : ''
                  }`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
          </button>

          <div
            id="change-name-panel"
            aria-hidden={!nameDropdownOpen}
            inert={!nameDropdownOpen ? true : undefined}
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${nameDropdownOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
          >
            <div className="overflow-hidden">
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="border-t border-[#EAE8E3] bg-[#FAF9F7]/60 px-5 py-5 sm:px-6 space-y-4 dark:border-white/[0.08] dark:bg-white/[0.02]"
              >
                <FieldWrapper
                  id="account-new-name"
                  label={t('account.newName')}
                  required
                  error={errors.full_name?.message}
                >
                  <Input
                    id="account-new-name"
                    type="text"
                    autoComplete="name"
                    placeholder={t('account.newNamePlaceholder')}
                    hasError={Boolean(errors.full_name)}
                    {...register('full_name')}
                  />
                </FieldWrapper>

                <FieldWrapper
                  id="account-confirm-name"
                  label={t('account.confirmName')}
                  required
                  error={errors.confirm_full_name?.message}
                >
                  <Input
                    id="account-confirm-name"
                    type="text"
                    autoComplete="off"
                    placeholder={t('account.confirmNamePlaceholder')}
                    hasError={Boolean(errors.confirm_full_name)}
                    {...register('confirm_full_name')}
                  />
                </FieldWrapper>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <Button type="button" variant="secondary" size="sm" onClick={toggleNameDropdown}>
                    {t('common.cancel')}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!isOnline}
                    isLoading={isSubmitting}
                    loadingLabel={t('common.saving')}
                  >
                    {t('account.saveChanges')}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <Link
          to="/reset-password"
          className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 text-sm text-[#18181B] transition-colors hover:bg-[#FAF9F7] dark:text-[#F4F4F5] dark:hover:bg-white/[0.03]"
        >
          <span className="inline-flex items-center gap-3 font-medium">
            <KeyRound
              className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>{t('account.changePassword')}</span>
          </span>
          <ChevronRight
            className="h-4 w-4 text-[#9C9A94] dark:text-[#71717A]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </Link>

        <button
          type="button"
          disabled={loggingOut}
          onClick={() => setSignOutConfirmOpen(true)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 text-sm font-medium text-red-600 transition-colors hover:bg-red-50/60 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950/25 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{loggingOut ? t('account.signingOut') : t('account.signOut')}</span>
          </span>
        </button>
      </div>

      <ConfirmDialog
        open={signOutConfirmOpen}
        onClose={() => {
          if (!loggingOut) setSignOutConfirmOpen(false);
        }}
        onConfirm={() => void handleSignOut()}
        title={t('account.signOutConfirmTitle')}
        description={t('account.signOutConfirmBody')}
        confirmLabel={t('account.signOutConfirmAction')}
        variant="danger"
        isLoading={loggingOut}
      />
    </div>
  );
}
