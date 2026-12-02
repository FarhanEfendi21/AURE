import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { requestPasswordReset, verifyAdminMfaChallenge } from '@/services/auth.service';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { isTurnstileConfigured } from '@/lib/turnstile-config';
import {
  loginSchema,
  resetPasswordSchema,
  type LoginFormValues,
  type ResetPasswordValues,
} from '@/lib/validators/schemas';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

export function AdminLoginPage() {
  const { t } = useLanguage();
  const {
    session,
    isAdmin,
    isLoading,
    mfaRequired: contextMfaRequired,
    mfaFactorId: contextMfaFactorId,
    signIn,
    signOut,
    refreshProfile,
  } = useAuth();
  const isOnline = useOnlineStatus();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const captchaRequired = isTurnstileConfigured();

  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [verifyingMfa, setVerifyingMfa] = useState(false);

  const activeFactorId =
    pendingFactorId ?? (contextMfaRequired ? (contextMfaFactorId ?? null) : null);
  const showMfaStep = Boolean(activeFactorId);

  useDocumentMeta({
    title: `${t('admin.loginTitle')} — ${store.store_name}`,
    description: t('admin.loginSubtitle'),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: '' },
  });

  if (!isLoading && session && isAdmin) {
    return <Navigate to={fromPath} replace />;
  }

  const onSubmitLogin = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const result = await signIn(values.email, values.password, captchaToken || undefined);
      if (result && result.mfaRequired && result.factorId) {
        setPendingFactorId(result.factorId);
        setTotpCode('');
        return;
      }
      toast.success(t('auth.welcomeBack'));
      navigate(fromPath, { replace: true });
    } catch (err) {
      setCaptchaResetKey((k) => k + 1);
      setAuthError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  const onSubmitMfa = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeFactorId) return;
    setAuthError(null);
    setVerifyingMfa(true);
    try {
      await verifyAdminMfaChallenge(activeFactorId, totpCode);
      await refreshProfile();
      toast.success(t('auth.welcomeBack'));
      navigate(fromPath, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setVerifyingMfa(false);
    }
  };

  const handleCancelMfa = async () => {
    setPendingFactorId(null);
    setTotpCode('');
    setAuthError(null);
    if (session) {
      await signOut();
    }
  };

  const onSubmitReset = async (values: ResetPasswordValues) => {
    setAuthError(null);
    try {
      await requestPasswordReset(values.email, captchaToken || undefined);
      setResetSent(true);
      toast.success(t('auth.resetSentInfo'));
    } catch (err) {
      setCaptchaResetKey((k) => k + 1);
      setAuthError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  return (
    <AuthShell
      title={
        showMfaStep
          ? t('admin.mfaTitle')
          : resetMode
            ? t('auth.resetTitle')
            : t('admin.loginTitle')
      }
      subtitle={
        showMfaStep
          ? t('admin.mfaSubtitle')
          : resetMode
            ? t('auth.resetSubtitle')
            : t('admin.loginSubtitle')
      }
      footer={
        !resetMode && !showMfaStep ? (
          <Link
            to="/home"
            className="text-sm text-[#667085] transition-colors hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            {t('admin.backToStorefront')}
          </Link>
        ) : undefined
      }
    >
      {authError && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
        >
          {authError}
        </div>
      )}

      {showMfaStep ? (
        <form onSubmit={(e) => void onSubmitMfa(e)} noValidate className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#6B6B73] dark:border-white/[0.08] dark:bg-[#19191F] dark:text-[#A1A1AA]">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#18181B] dark:text-[#F4F4F5]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <span>{t('admin.mfaSubtitle')}</span>
          </div>

          <FieldWrapper id="admin-totp-code" label={t('admin.mfaCodeLabel')} required>
            <Input
              id="admin-totp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('admin.mfaCodePlaceholder')}
              className="tracking-[0.24em] text-center font-medium tabular-nums"
              autoFocus
            />
          </FieldWrapper>

          <Button
            type="submit"
            className="w-full"
            disabled={!isOnline || totpCode.length !== 6}
            isLoading={verifyingMfa}
            loadingLabel={t('auth.verifying')}
          >
            {t('admin.mfaVerifyCta')}
          </Button>

          <button
            type="button"
            onClick={() => void handleCancelMfa()}
            className="w-full text-center text-xs font-medium text-[#667085] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
          >
            {t('admin.mfaCancel')}
          </button>
        </form>
      ) : resetMode ? (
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
              id="admin-reset-email"
              label={t('auth.email')}
              required
              error={resetForm.formState.errors.email?.message}
            >
              <Input
                id="admin-reset-email"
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
          <FieldWrapper id="admin-email" label={t('auth.email')} required error={errors.email?.message}>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder={t('auth.emailPlaceholder')}
              hasError={Boolean(errors.email)}
              {...register('email')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="admin-password"
            label={t('auth.password')}
            required
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="admin-password"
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
            {t('admin.loginCta')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
