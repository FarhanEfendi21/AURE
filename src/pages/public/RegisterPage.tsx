import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { signUpCustomer } from '@/services/auth.service';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { isTurnstileConfigured } from '@/lib/turnstile-config';
import {
  customerRegisterSchema,
  getSafeRedirectPath,
  type CustomerRegisterValues,
} from '@/lib/validators/schemas';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

export function RegisterPage() {
  const { t } = useLanguage();
  const { session, isLoading } = useAuth();
  const isOnline = useOnlineStatus();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const safeRedirect = getSafeRedirectPath(searchParams.get('redirect'), '/home');
  const redirectPath = safeRedirect === '/account' || safeRedirect === '/' ? '/home' : safeRedirect;

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const captchaRequired = isTurnstileConfigured();

  useDocumentMeta({
    title: `${t('auth.signUp')} — ${store.store_name}`,
    description: t('auth.registerSubtitle'),
    canonicalPath: '/register',
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CustomerRegisterValues>({
    resolver: zodResolver(customerRegisterSchema),
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      confirm_password: '',
    },
  });

  const watchedPassword = watch('password') ?? '';
  const hasMinLen = watchedPassword.length >= 8;
  const hasLetter = /[A-Za-z]/.test(watchedPassword);
  const hasNumber = /[0-9]/.test(watchedPassword);

  if (!isLoading && session && !isSubmitting) {
    return <Navigate to={redirectPath} replace />;
  }

  const onSubmit = async (values: CustomerRegisterValues) => {
    setSubmitError(null);
    try {
      await signUpCustomer(values, captchaToken || undefined);
      toast.success(t('auth.accountCreated'));
      const params = new URLSearchParams({ registered: '1' });
      if (redirectPath !== '/home') {
        params.set('redirect', redirectPath);
      }
      navigate(`/login?${params.toString()}`, {
        replace: true,
        state: { email: values.email.trim().toLowerCase() },
      });
    } catch (err) {
      setCaptchaResetKey((k) => k + 1);
      setSubmitError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link
            to={
              redirectPath !== '/home'
                ? `/login?redirect=${encodeURIComponent(redirectPath)}`
                : '/login'
            }
            className="font-medium text-[#111827] underline underline-offset-4 dark:text-[#F4F4F5]"
          >
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      {submitError && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FieldWrapper
          id="reg-name"
          label={t('auth.fullName')}
          required
          error={errors.full_name?.message}
        >
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder={t('auth.fullNamePlaceholder')}
            hasError={Boolean(errors.full_name)}
            {...register('full_name')}
          />
        </FieldWrapper>

        <FieldWrapper id="reg-email" label={t('auth.email')} required error={errors.email?.message}>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder={t('auth.emailPlaceholder')}
            hasError={Boolean(errors.email)}
            {...register('email')}
          />
        </FieldWrapper>

        <div className="space-y-2">
          <FieldWrapper
            id="reg-password"
            label={t('auth.password')}
            required
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={t('auth.newPasswordPlaceholder')}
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

          <ul
            aria-label={t('auth.passwordRules')}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085] dark:text-[#A1A1AA]"
          >
            {[
              { met: hasMinLen, label: t('auth.ruleMin8') },
              { met: hasLetter, label: t('auth.ruleLetter') },
              { met: hasNumber, label: t('auth.ruleNumber') },
            ].map((rule) => (
              <li
                key={rule.label}
                className={`inline-flex items-center gap-1 transition-colors ${rule.met ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''
                  }`}
              >
                <Check
                  className={`h-3.5 w-3.5 ${rule.met ? 'opacity-100' : 'opacity-30'}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <FieldWrapper
          id="reg-confirm"
          label={t('auth.confirmPassword')}
          required
          error={errors.confirm_password?.message}
        >
          <div className="relative">
            <Input
              id="reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('auth.confirmPasswordPlaceholder')}
              className="pr-11"
              hasError={Boolean(errors.confirm_password)}
              {...register('confirm_password')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? t('auth.hidePassword') : t('auth.showPassword')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[6px] p-1.5 text-[#667085] hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </FieldWrapper>

        <TurnstileWidget onTokenChange={setCaptchaToken} resetKey={captchaResetKey} />

        <Button
          type="submit"
          className="w-full"
          disabled={!isOnline || !isSupabaseConfigured || (captchaRequired && !captchaToken)}
          isLoading={isSubmitting}
          loadingLabel={t('auth.signingUp')}
        >
          {t('auth.signUp')}
        </Button>
      </form>
    </AuthShell>
  );
}
