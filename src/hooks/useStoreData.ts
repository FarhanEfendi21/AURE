import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/auth-context';
import { queryKeys } from '@/lib/query-client';
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  fetchCategoryBySlug,
  fetchPublicCategories,
  toggleCategoryActive,
  updateCategory,
} from '@/services/categories.service';
import {
  createProduct,
  fetchAdminDashboardStats,
  fetchAdminProductById,
  fetchAdminProducts,
  fetchPublicProductBySlug,
  fetchPublicProducts,
  updateProduct,
  updateProductQuickStatus,
} from '@/services/products.service';
import { fetchStoreSettings, saveStoreSettings } from '@/services/store-settings.service';
import type {
  CategoryFormValues,
  ProductFormValues,
  StoreSettingsFormValues,
} from '@/lib/validators/schemas';
import type {
  AdminProductFilters,
  AvailabilityStatus,
  Category,
  PaginatedResult,
  ProductWithRelations,
  PublicationStatus,
  PublicProductFilters,
  StoreSettings,
} from '@/types/database';

export function useStoreSettings() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const isAuthenticated = Boolean(session);
  const scope = isAuthenticated ? 'auth' : 'anon';

  return useQuery({
    queryKey: [...queryKeys.storeSettings, scope],
    queryFn: () => fetchStoreSettings(isAuthenticated),
    staleTime: 1000 * 60 * 5,
    placeholderData: () =>
      isAuthenticated
        ? qc.getQueryData<StoreSettings>([...queryKeys.storeSettings, 'anon'])
        : undefined,
  });
}

export function useSaveStoreSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ values, existingId }: { values: StoreSettingsFormValues; existingId?: string }) =>
      saveStoreSettings(values, existingId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.storeSettings });
    },
  });
}

export function usePublicCategories() {
  return useQuery({
    queryKey: queryKeys.categoriesPublic,
    queryFn: fetchPublicCategories,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCategoryBySlug(slug: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.categoryBySlug(slug),
    queryFn: () => fetchCategoryBySlug(slug),
    enabled: Boolean(slug),
    placeholderData: () => {
      if (!slug) return undefined;
      return qc
        .getQueryData<Category[]>(queryKeys.categoriesPublic)
        ?.find((cat) => cat.slug === slug && cat.is_active);
    },
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: queryKeys.categoriesAdmin,
    queryFn: fetchAdminCategories,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: CategoryFormValues) => createCategory(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: CategoryFormValues }) =>
      updateCategory(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function useToggleCategoryActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleCategoryActive(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function usePublicProducts(filters: PublicProductFilters = {}) {
  return useQuery({
    queryKey: queryKeys.productsPublic(filters),
    queryFn: () => fetchPublicProducts(filters),
  });
}

export function usePublicProductBySlug(slug: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.productBySlug(slug),
    queryFn: () => fetchPublicProductBySlug(slug),
    enabled: Boolean(slug),
    placeholderData: () => {
      if (!slug) return undefined;
      const cachedLists = qc.getQueriesData<PaginatedResult<ProductWithRelations>>({
        queryKey: ['products', 'public'],
      });
      for (const [, listData] of cachedLists) {
        const match = listData?.items.find((item) => item.slug === slug);
        if (match) return match;
      }
      return undefined;
    },
  });
}

export function useAdminProducts(filters: AdminProductFilters = {}) {
  return useQuery({
    queryKey: queryKeys.adminProducts(filters),
    queryFn: () => fetchAdminProducts(filters),
  });
}

export function useAdminProductById(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.adminProductById(id ?? ''),
    queryFn: () => fetchAdminProductById(id!),
    enabled: Boolean(id),
  });
}

export function useAdminDashboardStats() {
  return useQuery({
    queryKey: queryKeys.adminDashboardStats,
    queryFn: fetchAdminDashboardStats,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: ProductFormValues) => createProduct(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: ProductFormValues }) =>
      updateProduct(id, values),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminProductById(updated.id) });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}

export function useQuickUpdateProductStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: {
        publication_status?: PublicationStatus;
        availability_status?: AvailabilityStatus;
        is_featured?: boolean;
      };
    }) => updateProductQuickStatus(id, updates),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminProductById(updated.id) });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboardStats });
    },
  });
}
