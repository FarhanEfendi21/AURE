import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { updateUserPassword } from '@/services/auth.service';
import { newPasswordSchema, type NewPasswordValues } from '@/lib/validators/schemas';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';

export function ResetPasswordPage() {
  const { t } = useLanguage();
  const { session, isLoading } = useAuth();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useDocumentMeta({
    title: `${t('auth.newPasswordTitle')} — AURE`,
    description: t('auth.newPasswordSubtitle'),
    canonicalPath: '/reset-password',
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirm_password: '' },
  });

  const onSubmit = async (values: NewPasswordValues) => {
    setSubmitError(null);
    try {
      await updateUserPassword(values.password);
      toast.success(t('auth.passwordUpdated'));
      navigate('/account', { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t('common.retry'));
    }
  };

  return (
    <AuthShell title={t('auth.newPasswordTitle')} subtitle={t('auth.newPasswordSubtitle')}>
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#667085] dark:text-[#A1A1AA]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{t('auth.verifyingLink')}</span>
        </div>
      ) : !session ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-[#667085] dark:text-[#A1A1AA]">
            {t('auth.invalidRecoveryLink')}
          </p>
          <Link
            to="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[#111827] text-sm font-medium text-white hover:bg-[#1F2937] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
          >
            {t('auth.goToLogin')}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
            >
              {submitError}
            </div>
          )}

          <FieldWrapper
            id="new-password"
            label={t('auth.newPasswordTitle')}
            required
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="new-password"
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[6px] p-1.5 text-[#667085] dark:text-[#A1A1AA] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </FieldWrapper>

          <FieldWrapper
            id="confirm-new-password"
            label={t('auth.confirmPassword')}
            required
            error={errors.confirm_password?.message}
          >
            <Input
              id="confirm-new-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('auth.confirmPasswordPlaceholder')}
              hasError={Boolean(errors.confirm_password)}
              {...register('confirm_password')}
            />
          </FieldWrapper>

          <Button
            type="submit"
            className="w-full"
            disabled={!isOnline}
            isLoading={isSubmitting}
            loadingLabel={t('common.saving')}
          >
            {t('auth.saveNewPassword')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
