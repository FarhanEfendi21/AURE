import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, ChevronRight, KeyRound, Loader2, LogOut, Pencil, ShieldCheck, User } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { updateMyProfile } from '@/services/auth.service';
import { formatDateJakarta } from '@/lib/formatters';
import { customerProfileSchema, type CustomerProfileValues } from '@/lib/validators/schemas';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';

export function AccountPage() {
  const { locale, t } = useLanguage();
  const { session, user, profile, isAdmin, isLoading, signOut, refreshProfile } = useAuth();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;
  const [nameDropdownOpen, setNameDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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
    return <Navigate to="/login?redirect=/account" replace />;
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
      toast.success(t('account.signedOut'));
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setLoggingOut(false);
    }
  };

  const initial = fallbackName.trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16 space-y-8">
      <header className="flex flex-col items-center text-center space-y-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#EAE8E3] bg-white text-[#18181B] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5]">
          {initial ? (
            <span className="font-display-serif text-xl font-normal" aria-hidden="true">
              {initial}
            </span>
          ) : (
            <User className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>
        <div className="space-y-1 max-w-full">
          <h1 className="font-display-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {fallbackName || t('account.title')}
          </h1>
          <p className="truncate text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
            {user.email} ·{' '}
            {t('account.joined', {
              date: formatDateJakarta(profile?.created_at ?? user.created_at, false, locale),
            })}
          </p>
        </div>
      </header>

      <div className="overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-white divide-y divide-[#EAE8E3] dark:border-white/[0.08] dark:bg-[#141418] dark:divide-white/[0.08]">
        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F7]/70 px-5 py-4 sm:px-6 dark:bg-white/[0.02]">
            <div className="flex items-center gap-2.5 text-sm">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#18181B] dark:text-[#F4F4F5]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {t('account.adminBanner')}
              </span>
            </div>
            <Link
              to="/admin"
              className="inline-flex h-9 items-center rounded-[8px] bg-[#18181B] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              {t('account.openAdmin')}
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
                className={`h-4 w-4 shrink-0 text-[#9C9A94] dark:text-[#71717A] transition-transform duration-200 ${
                  nameDropdownOpen ? 'rotate-180' : ''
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
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              nameDropdownOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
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
          onClick={() => void handleSignOut()}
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
    </div>
  );
}
