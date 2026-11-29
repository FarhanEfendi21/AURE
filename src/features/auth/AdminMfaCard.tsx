import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  enrollAdminTotpFactor,
  listAdminTotpFactors,
  unenrollAdminTotpFactor,
  verifyAdminMfaChallenge,
  type AdminTotpEnrollment,
  type AdminTotpFactor,
} from '@/services/auth.service';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';

export function AdminMfaCard() {
  const { t } = useLanguage();
  const { refreshProfile } = useAuth();
  const isOnline = useOnlineStatus();

  const [loading, setLoading] = useState(true);
  const [verifiedFactor, setVerifiedFactor] = useState<AdminTotpFactor | null>(null);
  const [enrollment, setEnrollment] = useState<AdminTotpEnrollment | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const loadFactors = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const { factors } = await listAdminTotpFactors();
      setVerifiedFactor(factors.find((f) => f.status === 'verified') ?? null);
    } catch {
      // Ignore load errors in preview/offline state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  const handleStartEnroll = async () => {
    setBusy(true);
    try {
      const enrolled = await enrollAdminTotpFactor('AURE Admin');
      setEnrollment(enrolled);
      setCode('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmEnroll = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!enrollment) return;
    setBusy(true);
    try {
      await verifyAdminMfaChallenge(enrollment.factorId, code);
      await refreshProfile();
      setEnrollment(null);
      setCode('');
      await loadFactors();
      toast.success(t('admin.mfaActivatedToast'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (!verifiedFactor) return;
    setBusy(true);
    try {
      await unenrollAdminTotpFactor(verifiedFactor.id);
      await refreshProfile();
      setVerifiedFactor(null);
      toast.success(t('admin.mfaDisabledToast'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 dark:border-white/[0.08] dark:bg-[#141418]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] text-[#18181B] dark:border-white/[0.1] dark:bg-[#19191F] dark:text-[#F4F4F5]">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {t('admin.mfaCardTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-[#6B6B73] dark:text-[#A1A1AA]">
              {t('admin.mfaCardDesc')}
            </p>
          </div>
        </div>

        {!loading && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium ${
              verifiedFactor
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                verifiedFactor ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
              }`}
            />
            {verifiedFactor ? t('admin.mfaStatusActive') : t('admin.mfaStatusInactive')}
          </span>
        )}
      </div>

      {enrollment ? (
        <form
          onSubmit={(e) => void handleConfirmEnroll(e)}
          noValidate
          className="space-y-4 rounded-[12px] border border-[#EAE8E3] bg-[#FAF9F7] p-4 dark:border-white/[0.08] dark:bg-[#19191F]"
        >
          <p className="text-xs text-[#374151] dark:text-[#D4D4D8]">{t('admin.mfaScanGuide')}</p>

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            <div className="rounded-[10px] border border-[#EAE8E3] bg-white p-2.5">
              <img
                src={enrollment.qrCode}
                alt="TOTP QR Code"
                className="h-36 w-36 object-contain"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3 w-full">
              <div className="text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
                <span className="block font-medium text-[#18181B] dark:text-[#F4F4F5]">
                  {t('admin.mfaManualSecret')}
                </span>
                <code className="mt-1 inline-block break-all rounded-[6px] border border-[#EAE8E3] bg-white px-2 py-1 text-[11px] text-[#18181B] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5]">
                  {enrollment.secret}
                </code>
              </div>

              <FieldWrapper id="mfa-enroll-code" label={t('admin.mfaCodeLabel')} required>
                <Input
                  id="mfa-enroll-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={t('admin.mfaCodePlaceholder')}
                  className="max-w-[200px] tracking-[0.2em] tabular-nums"
                />
              </FieldWrapper>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setEnrollment(null);
                setCode('');
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isOnline || code.length !== 6}
              isLoading={busy}
              loadingLabel={t('common.processing')}
            >
              {t('admin.mfaConfirmActivate')}
            </Button>
          </div>
        </form>
      ) : (
        !loading && (
          <div className="flex justify-end">
            {verifiedFactor ? (
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={!isOnline || !isSupabaseConfigured}
                isLoading={busy}
                loadingLabel={t('admin.mfaDisabling')}
                onClick={() => void handleDisable()}
              >
                {t('admin.mfaDisableCta')}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!isOnline || !isSupabaseConfigured}
                isLoading={busy}
                loadingLabel={t('common.processing')}
                onClick={() => void handleStartEnroll()}
              >
                {t('admin.mfaEnableCta')}
              </Button>
            )}
          </div>
        )
      )}
    </section>
  );
}
