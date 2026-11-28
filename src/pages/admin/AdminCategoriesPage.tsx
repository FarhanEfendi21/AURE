import { useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, FolderTree, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useToggleCategoryActive,
  useUpdateCategory,
} from '@/hooks/useStoreData';
import { slugify } from '@/lib/formatters';
import { categoryFormSchema, type CategoryFormValues } from '@/lib/validators/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, ModalDialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FieldWrapper, Input, Textarea } from '@/components/ui/Input';
import type { Category } from '@/types/database';

export function AdminCategoriesPage() {
  const { t } = useLanguage();
  useDocumentMeta({
    title: `${t('admin.categoriesTitle')} — AURE`,
    description: t('admin.categoriesSubtitle'),
  });

  const isOnline = useOnlineStatus();
  const { data: categories = [], isLoading, isError, error, refetch } = useAdminCategories();

  const createCat = useCreateCategory();
  const updateCat = useUpdateCategory();
  const toggleCat = useToggleCategoryActive();
  const deleteCat = useDeleteCategory();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const manualSlugRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      sort_order: 0,
      is_active: true,
    },
  });

  const openCreateModal = () => {
    setEditing(null);
    manualSlugRef.current = false;
    reset({
      name: '',
      slug: '',
      description: '',
      sort_order: categories.length + 1,
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditing(cat);
    manualSlugRef.current = true;
    reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      sort_order: cat.sort_order,
      is_active: cat.is_active,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      if (editing) {
        await updateCat.mutateAsync({ id: editing.id, values });
        toast.success(`Kategori “${values.name}” diperbarui.`);
      } else {
        await createCat.mutateAsync(values);
        toast.success(`Kategori “${values.name}” berhasil ditambahkan.`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      await toggleCat.mutateAsync({ id: cat.id, isActive: !cat.is_active });
      toast.success(
        !cat.is_active
          ? `Kategori “${cat.name}” diaktifkan kembali.`
          : `Kategori “${cat.name}” dinonaktifkan dari filter publik.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah status kategori.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCat.mutateAsync(deleteTarget.id);
      toast.success(`Kategori “${deleteTarget.name}” berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            {t('admin.categoriesTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
            {t('admin.categoriesSubtitle')}
          </p>
        </div>

        <Button onClick={openCreateModal} disabled={!isOnline}>
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('admin.addCategory')}
          </span>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-[14px] border border-[#EAE8E3] bg-white p-5 dark:border-white/[0.08] dark:bg-[#141418]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-[#FAF9F7] dark:bg-[#1A1A20]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<FolderTree className="h-5 w-5" aria-hidden="true" />}
          title={t('catalog.loadErrorTitle')}
          description={error instanceof Error ? error.message : t('catalog.loadErrorDesc')}
          action={<Button onClick={() => void refetch()}>{t('common.retry')}</Button>}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-5 w-5" aria-hidden="true" />}
          title={t('adminCat.emptyTitle')}
          description={t('adminCat.emptyDesc')}
          action={
            <Button onClick={openCreateModal} disabled={!isOnline}>
              {t('adminCat.createFirst')}
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[#EAE8E3] overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#141418]">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col gap-3 p-4 hover:bg-[#FAF9F7] dark:hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between sm:px-5 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#FAF9F7] border border-[#EAE8E3] px-2 py-0.5 text-xs font-medium text-[#6B6B73] dark:bg-[#1A1A20] dark:border-white/[0.08] dark:text-[#A1A1AA] tabular-nums">
                    #{cat.sort_order}
                  </span>
                  <h2 className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                    {cat.name}
                  </h2>
                  <code className="text-xs text-[#6B6B73] dark:text-[#A1A1AA]">/{cat.slug}</code>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      cat.is_active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-[#EAE8E3] bg-[#FAF9F7] text-[#6B6B73] dark:border-white/10 dark:bg-[#1C1C22] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {cat.is_active ? t('adminCat.active') : t('adminCat.inactive')}
                  </span>
                </div>
                {cat.description && (
                  <p className="text-xs text-[#6B6B73] dark:text-[#A1A1AA] line-clamp-2">
                    {cat.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!isOnline || toggleCat.isPending}
                  onClick={() => void handleToggleActive(cat)}
                >
                  {cat.is_active ? t('adminCat.deactivate') : t('adminCat.activate')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!isOnline}
                  onClick={() => openEditModal(cat)}
                >
                  <span className="inline-flex items-center gap-1">
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.edit')}
                  </span>
                </Button>
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => setDeleteTarget(cat)}
                  aria-label={`${t('common.delete')} ${cat.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#EAE8E3] text-[#71717A] hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('adminCat.editModalTitle') : t('adminCat.addModalTitle')}
        description={t('adminCat.modalDesc')}
      >
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FieldWrapper
            id="cat-name"
            label={t('adminCat.nameLabel')}
            required
            error={errors.name?.message}
          >
            <Input
              id="cat-name"
              autoComplete="off"
              placeholder="Luaran…"
              hasError={Boolean(errors.name)}
              {...register('name', {
                onChange: (e: ChangeEvent<HTMLInputElement>) => {
                  if (!editing && !manualSlugRef.current) {
                    setValue('slug', slugify(e.target.value), { shouldValidate: false });
                  }
                },
              })}
            />
          </FieldWrapper>

          <FieldWrapper
            id="cat-slug"
            label="Slug"
            required
            helperText="/categories/slug"
            error={errors.slug?.message}
          >
            <Input
              id="cat-slug"
              autoComplete="off"
              spellCheck={false}
              placeholder="luaran…"
              hasError={Boolean(errors.slug)}
              {...register('slug', {
                onChange: () => {
                  manualSlugRef.current = true;
                },
              })}
            />
          </FieldWrapper>

          <FieldWrapper
            id="cat-desc"
            label={t('adminCat.descLabel')}
            error={errors.description?.message}
          >
            <Textarea
              id="cat-desc"
              rows={3}
              placeholder="Blazer, jaket, kardigan…"
              {...register('description')}
            />
          </FieldWrapper>

          <FieldWrapper
            id="cat-order"
            label={t('adminCat.orderLabel')}
            required
            helperText={t('adminCat.orderHelper')}
            error={errors.sort_order?.message}
          >
            <Input
              id="cat-order"
              type="number"
              inputMode="numeric"
              min={0}
              hasError={Boolean(errors.sort_order)}
              onWheel={(e) => e.currentTarget.blur()}
              {...register('sort_order')}
            />
          </FieldWrapper>

          <label className="flex items-center gap-2.5 text-sm text-[#18181B] dark:text-[#F4F4F5] cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-[#D4D1C9] accent-[#18181B] dark:border-white/20 dark:accent-[#F4F4F5]"
              {...register('is_active')}
            />
            <span>{t('adminCat.activeCheck')}</span>
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={!isOnline}
              isLoading={isSubmitting || createCat.isPending || updateCat.isPending}
              loadingLabel={t('common.saving')}
            >
              {editing ? t('adminForm.saveChanges') : t('admin.addCategory')}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('adminCat.deleteTitle', { name: deleteTarget?.name ?? '' })}
        description={t('adminCat.deleteDesc')}
        confirmLabel={t('adminCat.deleteConfirm')}
        variant="danger"
        isLoading={deleteCat.isPending}
      />
    </div>
  );
}
