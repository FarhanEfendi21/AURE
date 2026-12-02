import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { requestCustomerPasswordReset } from '@/services/auth.service';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { isTurnstileConfigured } from '@/lib/turnstile-config';
import {
  getSafeRedirectPath,
  loginSchema,
  resetPasswordSchema,
  type LoginFormValues,
  type ResetPasswordValues,
} from '@/lib/validators/schemas';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

export function LoginPage() {
  const { t } = useLanguage();
  const { session, isLoading, signInCustomer } = useAuth();
  const isOnline = useOnlineStatus();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const locationState = location.state as { from?: string; email?: string } | null;
  const registeredParam = searchParams.get('registered') === '1';
  const rawRedirect = searchParams.get('redirect') ?? locationState?.from ?? '/home';
  const safeRedirect = getSafeRedirectPath(rawRedirect, '/home');
  const redirectPath = safeRedirect === '/account' || safeRedirect === '/' ? '/home' : safeRedirect;

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const captchaRequired = isTurnstileConfigured();

  useDocumentMeta({
    title: `${t('auth.signIn')} — ${store.store_name}`,
    description: t('auth.loginSubtitle'),
    canonicalPath: '/login',
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: locationState?.email ?? '', password: '' },
  });

  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: '' },
  });

  if (!isLoading && session) {
    return <Navigate to={redirectPath} replace />;
  }

  const onSubmitLogin = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      await signInCustomer(values.email, values.password, captchaToken || undefined);
      toast.success(t('auth.welcomeBack'));
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setCaptchaResetKey((k) => k + 1);
      setAuthError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  const onSubmitReset = async (values: ResetPasswordValues) => {
    setAuthError(null);
    try {
      await requestCustomerPasswordReset(values.email, captchaToken || undefined);
      setResetSent(true);
      toast.success(t('auth.resetSentInfo'));
    } catch (err) {
      setCaptchaResetKey((k) => k + 1);
      setAuthError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  return (
    <AuthShell
      title={resetMode ? t('auth.resetTitle') : t('auth.loginTitle')}
      subtitle={resetMode ? t('auth.resetSubtitle') : t('auth.loginSubtitle')}
      footer={
        !resetMode ? (
          <>
            {t('auth.noAccount')}{' '}
            <Link
              to={
                redirectPath !== '/home'
                  ? `/register?redirect=${encodeURIComponent(redirectPath)}`
                  : '/register'
              }
              className="font-medium text-[#111827] underline underline-offset-4 dark:text-[#F4F4F5]"
            >
              {t('auth.registerNow')}
            </Link>
          </>
        ) : undefined
      }
    >
      {registeredParam && !resetMode && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('auth.registeredBanner')}</span>
        </div>
      )}

      {authError && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
        >
          {authError}
        </div>
      )}

      {resetMode ? (
        resetSent ? (
          <div className="space-y-4">
            <p className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/50 dark:text-emerald-200">
              {t('auth.resetSentInfo')}
            </p>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setResetMode(false);
                setResetSent(false);
              }}
            >
              {t('auth.backToLogin')}
            </Button>
          </div>
        ) : (
          <form onSubmit={resetForm.handleSubmit(onSubmitReset)} noValidate className="space-y-4">
            <FieldWrapper
              id="customer-reset-email"
              label={t('auth.email')}
              required
              error={resetForm.formState.errors.email?.message}
            >
              <Input
                id="customer-reset-email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder={t('auth.emailPlaceholder')}
                hasError={Boolean(resetForm.formState.errors.email)}
                {...resetForm.register('email')}
              />
            </FieldWrapper>

            <TurnstileWidget onTokenChange={setCaptchaToken} resetKey={captchaResetKey} />

            <Button
              type="submit"
              className="w-full"
              disabled={!isOnline || !isSupabaseConfigured || (captchaRequired && !captchaToken)}
              isLoading={resetForm.formState.isSubmitting}
              loadingLabel={t('auth.sending')}
            >
              {t('auth.sendRecoveryLink')}
            </Button>

            <button
              type="button"
              onClick={() => {
                setResetMode(false);
                setAuthError(null);
              }}
              className="w-full text-center text-xs font-medium text-[#667085] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              {t('auth.backToLogin')}
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handleSubmit(onSubmitLogin)} noValidate className="space-y-4">
          <FieldWrapper id="login-email" label={t('auth.email')} required error={errors.email?.message}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder={t('auth.emailPlaceholder')}
              hasError={Boolean(errors.email)}
              {...register('email')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="login-password"
            label={t('auth.password')}
            required
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={t('auth.passwordPlaceholder')}
                className="pr-11"
                hasError={Boolean(errors.password)}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[6px] p-1.5 text-[#667085] hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </FieldWrapper>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setResetMode(true);
                setAuthError(null);
              }}
              className="text-xs font-medium text-[#667085] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              {t('auth.forgotPassword')}
            </button>
          </div>

          <TurnstileWidget onTokenChange={setCaptchaToken} resetKey={captchaResetKey} />

          <Button
            type="submit"
            className="w-full"
            disabled={!isOnline || !isSupabaseConfigured || (captchaRequired && !captchaToken)}
            isLoading={isSubmitting}
            loadingLabel={t('auth.verifying')}
          >
            {t('auth.signIn')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
