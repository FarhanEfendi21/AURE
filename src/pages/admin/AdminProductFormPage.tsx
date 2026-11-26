import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import {
  useAdminCategories,
  useAdminProductById,
  useCreateProduct,
  useUpdateProduct,
} from '@/hooks/useStoreData';
import { slugify } from '@/lib/formatters';
import { productFormSchema, type ProductFormValues } from '@/lib/validators/schemas';
import { uploadProductImage } from '@/services/storage.service';
import {
  ProductImageManager,
  type QueuedImageItem,
} from '@/features/products/ProductImageManager';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();

  useDocumentMeta({
    title: isEditMode ? 'Edit Produk — Admin' : 'Tambah Produk — Admin',
    description: 'Formulir pengelolaan data produk dan foto preloved.',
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
    handleSubmit,
    watch,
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

  useUnsavedChanges(isDirty || queuedImages.length > 0);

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

  // Auto-generate slug from name when creating a new product
  const watchedName = watch('name');
  const watchedPrice = watch('price');
  const watchedBrand = watch('brand');
  const watchedSize = watch('size');
  const watchedCategoryId = watch('category_id');
  const watchedCondition = watch('condition');
  const watchedAvailability = watch('availability_status');
  const watchedIsFeatured = watch('is_featured');
  const selectedCategoryName = categories.find((c) => c.id === watchedCategoryId)?.name;
  useEffect(() => {
    if (!isEditMode && !manualSlugRef.current) {
      setValue('slug', slugify(watchedName), { shouldValidate: false });
    }
  }, [watchedName, isEditMode, setValue]);

  const onSubmit = async (values: ProductFormValues, overridePublication?: 'draft' | 'published') => {
    if (!isOnline) {
      toast.error('Tidak dapat menyimpan perubahan saat offline.');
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
          for (let i = 0; i < queuedImages.length; i++) {
            const item = queuedImages[i];
            try {
              await uploadProductImage({
                productId: created.id,
                file: item.file,
                altText: item.altText || `Foto ${created.name}`,
                sortOrder: i,
                isCover: item.isCover || i === 0,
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
        setQueuedImages([]);
        navigate('/admin/products', { replace: true });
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
        <span>Memuat data produk…</span>
      </div>
    );
  }

  if (isEditMode && (productError || !existingProduct)) {
    return (
      <EmptyState
        title="Produk tidak ditemukan"
        description="Data produk tidak dapat dimuat atau sudah dihapus."
        action={
          <Link
            to="/admin/products"
            className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
          >
            Kembali ke Daftar Produk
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
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B73] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Daftar Produk</span>
          </Link>
          <h1 className="mt-1.5 font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {isEditMode ? 'Edit Produk' : 'Tambah Produk Baru'}
          </h1>
        </div>

        {isEditMode && existingProduct?.publication_status === 'published' && (
          <Link
            to={`/products/${existingProduct.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-[10px] border border-[#EAE8E3] bg-white px-4 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors"
          >
            Lihat di Storefront →
          </Link>
        )}
      </div>

      {!categoriesLoading && categories.length === 0 && (
        <div
          role="alert"
          className="rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          Belum ada kategori tersedia. Tambahkan minimal satu kategori di menu{' '}
          <Link to="/admin/categories" className="font-semibold underline">
            Kategori
          </Link>{' '}
          sebelum menyimpan produk.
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
              Informasi Dasar
            </h2>

            <FieldWrapper id="prod-name" label="Nama Produk" required error={errors.name?.message}>
              <Input
                id="prod-name"
                autoComplete="off"
                placeholder="Contoh: Kemeja Linen Putih Uniqlo…"
                hasError={Boolean(errors.name)}
                {...register('name')}
              />
            </FieldWrapper>

            <FieldWrapper
              id="prod-slug"
              label="Slug URL"
              required
              helperText="Dipakai sebagai alamat produk (/products/slug-produk). Harus unik."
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
              <FieldWrapper
                id="prod-price"
                label="Harga (IDR)"
                required
                helperText="Angka bulat Rupiah tanpa titik/simbol, mis. 125000."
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
                  {...register('price')}
                />
              </FieldWrapper>

              <FieldWrapper
                id="prod-condition"
                label="Kondisi Barang"
                required
                error={errors.condition?.message}
              >
                <Select
                  id="prod-condition"
                  hasError={Boolean(errors.condition)}
                  {...register('condition')}
                >
                  <option value="like_new">Seperti Baru</option>
                  <option value="good">Bagus</option>
                  <option value="fair">Layak Pakai</option>
                </Select>
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="prod-description"
              label="Deskripsi & Catatan Kondisi"
              required
              helperText="Jelaskan bahan, detail penting, dan kekurangan/minor defect secara jujur."
              error={errors.description?.message}
            >
              <Textarea
                id="prod-description"
                rows={5}
                placeholder="Contoh: Kemeja linen adem dipakai 2 kali. Tidak ada noda, kancing lengkap…"
                hasError={Boolean(errors.description)}
                {...register('description')}
              />
            </FieldWrapper>
          </section>

          {/* Optional Attributes */}
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 space-y-4 dark:border-white/[0.08] dark:bg-[#141418]">
            <h2 className="text-base font-medium text-[#18181B] dark:text-[#F4F4F5]">
              Detail Tambahan (Opsional)
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper id="prod-brand" label="Merek" error={errors.brand?.message}>
                <Input
                  id="prod-brand"
                  autoComplete="off"
                  placeholder="Contoh: Uniqlo, Zara, Lokal…"
                  {...register('brand')}
                />
              </FieldWrapper>

              <FieldWrapper id="prod-size" label="Ukuran" error={errors.size?.message}>
                <Input
                  id="prod-size"
                  autoComplete="off"
                  placeholder="Contoh: M / 27 / 38 / All Size…"
                  {...register('size')}
                />
              </FieldWrapper>

              <FieldWrapper id="prod-color" label="Warna" error={errors.color?.message}>
                <Input
                  id="prod-color"
                  autoComplete="off"
                  placeholder="Contoh: Putih gading, Hitam…"
                  {...register('color')}
                />
              </FieldWrapper>

              <FieldWrapper id="prod-material" label="Bahan" error={errors.material?.message}>
                <Input
                  id="prod-material"
                  autoComplete="off"
                  placeholder="Contoh: 100% Linen, Katun, Kulit…"
                  {...register('material')}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              id="prod-measurements"
              label="Detail Pengukuran"
              helperText="Cantumkan lingkar dada, panjang baju, panjang insole, atau dimensi tas."
              error={errors.measurements?.message}
            >
              <Textarea
                id="prod-measurements"
                rows={3}
                placeholder="Contoh: Lingkar dada 104 cm, panjang 68 cm, panjang lengan 58 cm…"
                {...register('measurements')}
              />
            </FieldWrapper>
          </section>

          {/* Images Section */}
          <section className="rounded-[14px] border border-[#EAE8E3] bg-white p-5 sm:p-6 dark:border-white/[0.08] dark:bg-[#141418]">
            <ProductImageManager
              productId={isEditMode ? id ?? null : null}
              productName={watchedName}
              previewMeta={{
                name: watchedName,
                price: Number(watchedPrice) || 0,
                brand: watchedBrand || undefined,
                categoryName: selectedCategoryName,
                size: watchedSize || undefined,
                condition: watchedCondition,
                availabilityStatus: watchedAvailability,
                isFeatured: Boolean(watchedIsFeatured),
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
              Kategori & Status
            </h2>

            <FieldWrapper
              id="prod-category"
              label="Kategori"
              required
              error={errors.category_id?.message}
            >
              <Select
                id="prod-category"
                hasError={Boolean(errors.category_id)}
                {...register('category_id')}
              >
                <option value="">Pilih kategori…</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.is_active ? ' (Nonaktif)' : ''}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper
              id="prod-availability"
              label="Status Ketersediaan"
              required
              helperText="Terpisah dari status publikasi."
              error={errors.availability_status?.message}
            >
              <Select id="prod-availability" {...register('availability_status')}>
                <option value="available">Tersedia</option>
                <option value="reserved">Dipesan (Reserved)</option>
                <option value="sold">Terjual (Sold)</option>
              </Select>
            </FieldWrapper>

            {isEditMode && (
              <FieldWrapper
                id="prod-publication"
                label="Status Publikasi"
                required
                error={errors.publication_status?.message}
              >
                <Select id="prod-publication" {...register('publication_status')}>
                  <option value="draft">Draf (Hanya Admin)</option>
                  <option value="published">Dipublikasikan (Publik)</option>
                  <option value="archived">Diarsipkan (Tersembunyi)</option>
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
                  Produk Unggulan
                </strong>
                Tampilkan pada bagian Kurasi Editor di halaman beranda.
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
                loadingLabel="Menyimpan…"
              >
                Simpan Perubahan
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  className="w-full"
                  disabled={!isOnline || busy}
                  isLoading={busy && submittingStatus === 'published'}
                  loadingLabel="Memublikasikan…"
                  onClick={handleSubmit((vals) => onSubmit(vals, 'published'))}
                >
                  Publikasikan Produk
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  disabled={!isOnline || busy}
                  isLoading={busy && submittingStatus === 'draft'}
                  loadingLabel="Menyimpan Draf…"
                  onClick={handleSubmit((vals) => onSubmit(vals, 'draft'))}
                >
                  Simpan sebagai Draf
                </Button>
              </>
            )}

            <Link
              to="/admin/products"
              className="flex h-10 w-full items-center justify-center rounded-[10px] text-sm font-medium text-[#6B6B73] hover:bg-[#FAF9F7] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.05] dark:hover:text-[#F4F4F5] transition-colors"
            >
              Batal
            </Link>
          </section>
        </div>
      </form>
    </div>
  );
}
