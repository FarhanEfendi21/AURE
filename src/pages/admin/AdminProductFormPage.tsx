import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import {
  useAdminCategories,
  useAdminProductById,
  useCreateProduct,
  useUpdateProduct,
} from '@/hooks/useStoreData';
import { formatRupiah, slugify } from '@/lib/formatters';
import {
  getSafeRedirectPath,
  productFormSchema,
  type ProductFormValues,
} from '@/lib/validators/schemas';
import { uploadProductImage } from '@/services/storage.service';
import {
  ProductImageManager,
  type QueuedImageItem,
} from '@/features/products/ProductImageManager';
import { Button } from '@/components/ui/Button';
import { UnsavedChangesDialog } from '@/components/ui/Dialog';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

function PriceFormattedReadout({ control }: { control: Control<ProductFormValues> }) {
  const rawPrice = useWatch({ control, name: 'price' });
  const numeric = Number(rawPrice);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return (
    <p className="text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
      = {formatRupiah(numeric)}
    </p>
  );
}

export function AdminProductFormPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = getSafeRedirectPath(
    (location.state as { returnTo?: string } | null)?.returnTo,
    '/admin/products',
  );
  const isOnline = useOnlineStatus();

  useDocumentMeta({
    title: `${isEditMode ? t('adminForm.editTitle') : t('adminForm.newTitle')} — AURE`,
    description: t('admin.productsSubtitle'),
  });

  const { data: categories = [], isLoading: categoriesLoading } = useAdminCategories();
  const {
    data: existingProduct,
    isLoading: productLoading,
    isError: productError,
    refetch: refetchProduct,
  } = useAdminProductById(id);

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const [queuedImages, setQueuedImages] = useState<QueuedImageItem[]>([]);
  const [submittingStatus, setSubmittingStatus] = useState<'draft' | 'published' | null>(null);
  const manualSlugRef = useRef(isEditMode);
  const hydratedProductIdRef = useRef<string | null>(null);

  const {
    register,
    control,
    getValues,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      category_id: '',
      price: 0,
      condition: 'good',
      description: '',
      brand: '',
      size: '',
      color: '',
      material: '',
      measurements: '',
      publication_status: 'draft',
      availability_status: 'available',
      is_featured: false,
    },
  });

  const { blocker, bypassNavigation } = useUnsavedChanges(isDirty || queuedImages.length > 0);

  useEffect(() => {
    hydratedProductIdRef.current = null;
    manualSlugRef.current = isEditMode;
  }, [id, isEditMode]);

  // Hydrate once per product id so photo/background refetches never wipe unsaved edits (FR-ADM-04)
  useEffect(() => {
    if (!isEditMode || !existingProduct) return;
    if (hydratedProductIdRef.current === existingProduct.id) return;
    hydratedProductIdRef.current = existingProduct.id;
    manualSlugRef.current = true;
    reset({
      name: existingProduct.name,
      slug: existingProduct.slug,
      category_id: existingProduct.category_id,
      price: existingProduct.price,
      condition: existingProduct.condition,
      description: existingProduct.description,
      brand: existingProduct.brand ?? '',
      size: existingProduct.size ?? '',
      color: existingProduct.color ?? '',
      material: existingProduct.material ?? '',
      measurements: existingProduct.measurements ?? '',
      publication_status: existingProduct.publication_status,
      availability_status: existingProduct.availability_status,
      is_featured: existingProduct.is_featured,
    });
  }, [isEditMode, existingProduct, reset]);

  const onSubmit = async (values: ProductFormValues, overridePublication?: 'draft' | 'published') => {
    if (!isOnline) {
      toast.error(t('offline.adminBanner'));
      return;
    }

    const finalValues: ProductFormValues = overridePublication
      ? { ...values, publication_status: overridePublication }
      : values;

    setSubmittingStatus(overridePublication ?? null);
    try {
      if (isEditMode && id) {
        await updateMutation.mutateAsync({ id, values: finalValues });
        toast.success('Perubahan produk berhasil disimpan.');
        reset(finalValues);
      } else {
        const created = await createMutation.mutateAsync(finalValues);

        // Upload queued photos after product record exists
        if (queuedImages.length > 0) {
          let failedCount = 0;
          const hasExplicitCover = queuedImages.some((q) => q.isCover);
          for (let i = 0; i < queuedImages.length; i++) {
            const item = queuedImages[i];
            try {
              await uploadProductImage({
                productId: created.id,
                file: item.file,
                altText: item.altText || `Foto ${created.name}`,
                sortOrder: i,
                isCover: hasExplicitCover ? item.isCover : i === 0,
              });
            } catch (uploadErr) {
              failedCount++;
              toast.error(
                uploadErr instanceof Error
                  ? uploadErr.message
                  : `Gagal mengunggah ${item.file.name}.`,
              );
            }
          }

          if (failedCount > 0) {
            toast.warning(
              `Produk tersimpan, namun ${failedCount} foto gagal diunggah. Anda dapat mencoba unggah ulang di halaman edit.`,
            );
            bypassNavigation();
            setQueuedImages([]);
            navigate(`/admin/products/${created.id}/edit`, { replace: true });
            return;
          }
        }

        toast.success(
          finalValues.publication_status === 'published'
            ? 'Produk berhasil dipublikasikan ke storefront.'
            : 'Produk berhasil disimpan sebagai draf.',
        );
        bypassNavigation();
        setQueuedImages([]);
        navigate(returnTo, { replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSubmittingStatus(null);
    }
  };

  if (isEditMode && productLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        <span>{t('common.loading')}</span>
      </div>
    );
  }

  if (isEditMode && (productError || !existingProduct)) {
    return (
      <EmptyState
        title={t('adminForm.notFoundTitle')}
        description={t('adminForm.notFoundDesc')}
        action={
          <Link
            to={returnTo}
            className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
          >
            {t('adminForm.backToList')}
          </Link>
        }
      />
    );
  }

  const busy = isSubmitting || createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={returnTo}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B73] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('adminForm.backToList')}</span>
          </Link>
          <h1 className="mt-1.5 font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {isEditMode ? t('adminForm.editTitle') : t('adminForm.newTitle')}
          </h1>
        </div>

        {isEditMode && existingProduct?.publication_status === 'published' && (
          <Link
            to={`/products/${existingProduct.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-[10px] border border-[#EAE8E3] bg-white px-4 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors"
          >
            {t('adminForm.viewOnStorefront')}
          </Link>
        )}
      </div>

      {!categoriesLoading && categories.length === 0 && (
        <div
          role="alert"
          className="rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t('adminForm.noCategoryWarningPre')}{' '}
          <Link to="/admin/categories" className="font-semibold underline">
            {t('admin.categories')}
          </Link>{' '}
          {t('adminForm.noCategoryWarningPost')}
        </div>
      )}

      <form
        onSubmit={handleSubmit((vals) => onSubmit(vals))}
        noValidate
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 space-y-4 dark:border-white/[0.08] dark:bg-[#141418]">
            <h2 className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {t('adminForm.basicInfo')}
            </h2>

            <FieldWrapper
              id="prod-name"
              label={t('adminForm.nameLabel')}
              required
              error={errors.name?.message}
            >
              <Input
                id="prod-name"
                autoComplete="off"
                placeholder={t('adminForm.namePlaceholder')}
                hasError={Boolean(errors.name)}
                {...register('name', {
                  onChange: (e: ChangeEvent<HTMLInputElement>) => {
                    if (!isEditMode && !manualSlugRef.current) {
                      setValue('slug', slugify(e.target.value), { shouldValidate: false });
                    }
                  },
                })}
              />
            </FieldWrapper>

            <FieldWrapper
              id="prod-slug"
              label={t('adminForm.slugLabel')}
              required
              helperText={t('adminForm.slugHelper')}
              error={errors.slug?.message}
            >
              <Input
                id="prod-slug"
                autoComplete="off"
                spellCheck={false}
                placeholder="kemeja-linen-putih-uniqlo…"
                hasError={Boolean(errors.slug)}
                {...register('slug', {
                  onChange: () => {
                    manualSlugRef.current = true;
                  },
                })}
              />
            </FieldWrapper>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldWrapper
                  id="prod-price"
                  label={t('adminForm.priceLabel')}
                  required
                  helperText={t('adminForm.priceHelper')}
                  error={errors.price?.message}
                >
                  <Input
                    id="prod-price"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    placeholder="125000…"
                    hasError={Boolean(errors.price)}
                    onWheel={(e) => e.currentTarget.blur()}
                    {...register('price')}
                  />
                </FieldWrapper>
                <PriceFormattedReadout control={control} />
              </div>

              <FieldWrapper
                id="prod-condition"
                label={t('adminForm.conditionLabel')}
                required
                error={errors.condition?.message}
              >
                <Select
                  id="prod-condition"
                  hasError={Boolean(errors.condition)}
                  {...register('condition')}
                >
                  <option value="like_new">{t('condition.like_new')}</option>
                  <option value="good">{t('condition.good')}</option>
                  <option value="fair">{t('condition.fair')}</option>
                </Select>
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="prod-description"
              label={t('adminForm.descLabel')}
              required
              helperText={t('adminForm.descHelper')}
              error={errors.description?.message}
            >
              <Textarea
                id="prod-description"
                rows={5}
                placeholder={t('adminForm.descPlaceholder')}
                hasError={Boolean(errors.description)}
                {...register('description')}
              />
            </FieldWrapper>
          </section>

          {/* Optional Attributes */}
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 space-y-4 dark:border-white/[0.08] dark:bg-[#141418]">
            <h2 className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {t('adminForm.extraDetails')}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                id="prod-brand"
                label={t('adminForm.brandLabel')}
                error={errors.brand?.message}
              >
                <Input
                  id="prod-brand"
                  autoComplete="off"
                  placeholder={t('adminForm.brandPlaceholder')}
                  {...register('brand')}
                />
              </FieldWrapper>

              <FieldWrapper
                id="prod-size"
                label={t('adminForm.sizeLabel')}
                error={errors.size?.message}
              >
                <Input
                  id="prod-size"
                  autoComplete="off"
                  placeholder={t('adminForm.sizePlaceholder')}
                  {...register('size')}
                />
              </FieldWrapper>

              <FieldWrapper
                id="prod-color"
                label={t('adminForm.colorLabel')}
                error={errors.color?.message}
              >
                <Input
                  id="prod-color"
                  autoComplete="off"
                  placeholder={t('adminForm.colorPlaceholder')}
                  {...register('color')}
                />
              </FieldWrapper>

              <FieldWrapper
                id="prod-material"
                label={t('adminForm.materialLabel')}
                error={errors.material?.message}
              >
                <Input
                  id="prod-material"
                  autoComplete="off"
                  placeholder={t('adminForm.materialPlaceholder')}
                  {...register('material')}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="prod-measurements"
              label={t('adminForm.measurementsLabel')}
              helperText={t('adminForm.measurementsHelper')}
              error={errors.measurements?.message}
            >
              <Textarea
                id="prod-measurements"
                rows={3}
                placeholder={t('adminForm.measurementsPlaceholder')}
                {...register('measurements')}
              />
            </FieldWrapper>
          </section>

          {/* Images Section */}
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 dark:border-white/[0.08] dark:bg-[#141418]">
            <ProductImageManager
              productId={isEditMode ? id ?? null : null}
              getPreviewMeta={() => {
                const v = getValues();
                return {
                  name: v.name,
                  price: Number(v.price) || 0,
                  brand: v.brand || undefined,
                  categoryName: categories.find((c) => c.id === v.category_id)?.name,
                  size: v.size || undefined,
                  condition: v.condition,
                  availabilityStatus: v.availability_status,
                  isFeatured: Boolean(v.is_featured),
                };
              }}
              existingImages={existingProduct?.product_images ?? []}
              onExistingImagesChange={() => void refetchProduct()}
              queuedImages={queuedImages}
              onQueuedImagesChange={setQueuedImages}
              disabled={!isOnline || busy}
            />
          </section>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-4 space-y-6">
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 space-y-4 dark:border-white/[0.08] dark:bg-[#141418]">
            <h2 className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]">
              {t('adminForm.categoryAndStatus')}
            </h2>

            <FieldWrapper
              id="prod-category"
              label={t('admin.categories')}
              required
              error={errors.category_id?.message}
            >
              <Select
                id="prod-category"
                hasError={Boolean(errors.category_id)}
                {...register('category_id')}
              >
                <option value="">{t('adminForm.selectCategory')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.is_active ? t('admin.inactiveSuffix') : ''}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper
              id="prod-availability"
              label={t('adminForm.availLabel')}
              required
              helperText={t('adminForm.availHelper')}
              error={errors.availability_status?.message}
            >
              <Select id="prod-availability" {...register('availability_status')}>
                <option value="available">{t('availability.available')}</option>
                <option value="reserved">{t('availability.reserved')}</option>
                <option value="sold">{t('availability.sold')}</option>
              </Select>
            </FieldWrapper>

            {isEditMode && (
              <FieldWrapper
                id="prod-publication"
                label={t('adminForm.pubLabel')}
                required
                error={errors.publication_status?.message}
              >
                <Select id="prod-publication" {...register('publication_status')}>
                  <option value="draft">{t('publication.draft')}</option>
                  <option value="published">{t('publication.published')}</option>
                  <option value="archived">{t('publication.archived')}</option>
                </Select>
              </FieldWrapper>
            )}

            <label className="flex items-start gap-3 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] p-3.5 dark:border-white/[0.08] dark:bg-[#18181D] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#D4D1C9] accent-[#18181B] dark:border-white/20 dark:accent-[#F4F4F5]"
                {...register('is_featured')}
              />
              <span className="text-xs leading-relaxed text-[#6B6B73] dark:text-[#A1A1AA]">
                <strong className="block text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                  {t('adminForm.featuredTitle')}
                </strong>
                {t('adminForm.featuredDesc')}
              </span>
            </label>
          </section>

          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 space-y-3 dark:border-white/[0.08] dark:bg-[#141418]">
            {isEditMode ? (
              <Button
                type="submit"
                className="w-full"
                disabled={!isOnline || busy}
                isLoading={busy}
                loadingLabel={t('common.saving')}
              >
                {t('adminForm.saveChanges')}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  className="w-full"
                  disabled={!isOnline || busy}
                  isLoading={busy && submittingStatus === 'published'}
                  loadingLabel={t('adminForm.publishing')}
                  onClick={handleSubmit((vals) => onSubmit(vals, 'published'))}
                >
                  {t('adminForm.publishProduct')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  disabled={!isOnline || busy}
                  isLoading={busy && submittingStatus === 'draft'}
                  loadingLabel={t('adminForm.savingDraft')}
                  onClick={handleSubmit((vals) => onSubmit(vals, 'draft'))}
                >
                  {t('adminForm.saveDraft')}
                </Button>
              </>
            )}

            <Link
              to={returnTo}
              className="flex h-10 w-full items-center justify-center rounded-[10px] text-sm font-medium text-[#6B6B73] hover:bg-[#FAF9F7] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.05] dark:hover:text-[#F4F4F5] transition-colors"
            >
              {t('common.cancel')}
            </Link>
          </section>
        </div>
      </form>

      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
