import { QueryClient } from '@tanstack/react-query';
import type { AdminProductFilters, PublicProductFilters } from '@/types/database';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: (failureCount, error) => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
        const message = error instanceof Error ? error.message.toLowerCase() : '';
        if (message.includes('forbidden') || message.includes('permission') || message.includes('jwt')) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

export const queryKeys = {
  storeSettings: ['store-settings'] as const,
  categoriesPublic: ['categories', 'public'] as const,
  categoriesAdmin: ['categories', 'admin'] as const,
  categoryBySlug: (slug: string) => ['categories', 'slug', slug] as const,
  productsPublic: (filters: PublicProductFilters) => ['products', 'public', filters] as const,
  productBySlug: (slug: string) => ['product', slug] as const,
  adminProducts: (filters: AdminProductFilters) => ['admin', 'products', filters] as const,
  adminProductById: (id: string) => ['admin', 'product', id] as const,
  adminDashboardStats: ['admin', 'dashboard-stats'] as const,
  authAdminCheck: (userId: string) => ['auth', 'is-admin', userId] as const,
};
