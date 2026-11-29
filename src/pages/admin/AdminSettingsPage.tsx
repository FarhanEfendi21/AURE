import { useEffect, useRef } from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { useSaveStoreSettings, useStoreSettings } from '@/hooks/useStoreData';
import {
  buildWhatsAppGeneralUrl,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
} from '@/lib/formatters';
import { storeSettingsSchema, type StoreSettingsFormValues } from '@/lib/validators/schemas';
import { Button } from '@/components/ui/Button';
import { UnsavedChangesDialog } from '@/components/ui/Dialog';
import { FieldWrapper, Input, Textarea } from '@/components/ui/Input';
import { AdminMfaCard } from '@/features/auth/AdminMfaCard';

function WhatsAppLivePreview({ control }: { control: Control<StoreSettingsFormValues> }) {
  const { locale, t } = useLanguage();
  const rawWa = useWatch({ control, name: 'whatsapp_number' }) ?? '';
  const watchedStoreName = useWatch({ control, name: 'store_name' }) || 'AURE';
  const normalizedWa = normalizeWhatsAppNumber(rawWa);
  const previewWaUrl = isValidWhatsAppNumber(normalizedWa)
    ? buildWhatsAppGeneralUrl(normalizedWa, watchedStoreName, locale)
    : '';

  if (!previewWaUrl) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
      <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {t('adminSet.waSavedFormat', { number: normalizedWa })}
      </span>
      <a
        href={previewWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
      >
        <span>{t('adminSet.waTestLink')}</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}

export function AdminSettingsPage() {
  const { t } = useLanguage();
  useDocumentMeta({
    title: `${t('admin.settingsTitle')} — AURE`,
    description: t('admin.settingsSubtitle'),
  });

  const isOnline = useOnlineStatus();
  const { data: settings, isLoading } = useStoreSettings();
  const saveMutation = useSaveStoreSettings();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<StoreSettingsFormValues>({
    resolver: zodResolver(storeSettingsSchema),
    defaultValues: {
      store_name: '',
      short_description: '',
      whatsapp_number: '',
      instagram_url: '',
      tiktok_url: '',
      contact_email: '',
      location_label: '',
      show_sold_products: true,
    },
  });

  const { blocker } = useUnsavedChanges(isDirty);

  const hydratedRef = useRef(false);

  // Hydrate once on initial load so background refetches never discard unsaved settings
  useEffect(() => {
    if (!settings || hydratedRef.current) return;
    hydratedRef.current = true;
    reset({
      store_name: settings.store_name,
      short_description: settings.short_description,
      whatsapp_number: settings.whatsapp_number,
      instagram_url: settings.instagram_url ?? '',
      tiktok_url: settings.tiktok_url ?? '',
      contact_email: settings.contact_email ?? '',
      location_label: settings.location_label ?? '',
      show_sold_products: settings.show_sold_products,
    });
  }, [settings, reset]);

  const onSubmit = async (values: StoreSettingsFormValues) => {
    try {
      const saved = await saveMutation.mutateAsync({
        values,
        existingId: settings?.id,
      });
      reset({
        store_name: saved.store_name,
        short_description: saved.short_description,
        whatsapp_number: saved.whatsapp_number,
        instagram_url: saved.instagram_url ?? '',
        tiktok_url: saved.tiktok_url ?? '',
        contact_email: saved.contact_email ?? '',
        location_label: saved.location_label ?? '',
        show_sold_products: saved.show_sold_products,
      });
      toast.success('Pengaturan toko berhasil disimpan.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-[14px] border border-[#EAE8E3] bg-white p-6 dark:border-white/[0.08] dark:bg-[#141418]">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded bg-[#FAF9F7] dark:bg-[#1A1A20]" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
          {t('admin.settingsTitle')}
        </h1>
        <p className="mt-1 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
          {t('admin.settingsSubtitle')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6 rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 dark:border-white/[0.08] dark:bg-[#141418]"
      >
        <FieldWrapper
          id="set-name"
          label={t('adminSet.nameLabel')}
          required
          error={errors.store_name?.message}
        >
          <Input
            id="set-name"
            autoComplete="organization"
            placeholder="AURE…"
            hasError={Boolean(errors.store_name)}
            {...register('store_name')}
          />
        </FieldWrapper>

        <FieldWrapper
          id="set-desc"
          label={t('adminSet.descLabel')}
          helperText={t('adminSet.descHelper')}
          error={errors.short_description?.message}
        >
          <Textarea
            id="set-desc"
            rows={3}
            placeholder="CURATED PRELOVED GOODS…"
            hasError={Boolean(errors.short_description)}
            {...register('short_description')}
          />
        </FieldWrapper>

        <div className="space-y-2">
          <FieldWrapper
            id="set-wa"
            label={t('adminSet.waLabel')}
            required
            helperText={t('adminSet.waHelper')}
            error={errors.whatsapp_number?.message}
          >
            <Input
              id="set-wa"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="6281234567890…"
              hasError={Boolean(errors.whatsapp_number)}
              {...register('whatsapp_number')}
            />
          </FieldWrapper>

          <WhatsAppLivePreview control={control} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FieldWrapper
            id="set-ig"
            label={t('adminSet.igLabel')}
            error={errors.instagram_url?.message}
          >
            <Input
              id="set-ig"
              type="url"
              spellCheck={false}
              placeholder="https://instagram.com/aure.preloved…"
              hasError={Boolean(errors.instagram_url)}
              {...register('instagram_url')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="set-tt"
            label={t('adminSet.ttLabel')}
            error={errors.tiktok_url?.message}
          >
            <Input
              id="set-tt"
              type="url"
              spellCheck={false}
              placeholder="https://tiktok.com/@aure.preloved…"
              hasError={Boolean(errors.tiktok_url)}
              {...register('tiktok_url')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="set-email"
            label={t('adminSet.emailLabel')}
            error={errors.contact_email?.message}
          >
            <Input
              id="set-email"
              type="email"
              spellCheck={false}
              placeholder="halo@aurepreloved.id…"
              hasError={Boolean(errors.contact_email)}
              {...register('contact_email')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="set-location"
            label={t('adminSet.locationLabel')}
            helperText={t('adminSet.locationHelper')}
            error={errors.location_label?.message}
          >
            <Input
              id="set-location"
              autoComplete="off"
              placeholder="Jakarta Selatan…"
              hasError={Boolean(errors.location_label)}
              {...register('location_label')}
            />
          </FieldWrapper>
        </div>

        <label className="flex items-start gap-3 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] p-4 dark:border-white/[0.08] dark:bg-[#18181D] cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-[#D4D1C9] accent-[#18181B] dark:border-white/20 dark:accent-[#F4F4F5]"
            {...register('show_sold_products')}
          />
          <span className="text-xs leading-relaxed text-[#6B6B73] dark:text-[#A1A1AA]">
            <strong className="block text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {t('adminSet.showSoldTitle')}
            </strong>
            {t('adminSet.showSoldDesc')}
          </span>
        </label>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={!isOnline}
            isLoading={isSubmitting || saveMutation.isPending}
            loadingLabel={t('common.saving')}
          >
            {t('admin.saveSettings')}
          </Button>
        </div>
      </form>

      <AdminMfaCard />

      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
