import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { mapSupabaseError } from '@/services/error-mapper';
import type { ProductFormValues } from '@/lib/validators/schemas';
import type {
  AdminDashboardStats,
  AdminProductFilters,
  AvailabilityStatus,
  PaginatedResult,
  Product,
  ProductWithRelations,
  PublicationStatus,
  PublicProductFilters,
} from '@/types/database';

const PRODUCT_SELECT = `
  *,
  category:categories (
    id,
    name,
    slug,
    is_active
  ),
  product_images (
    id,
    product_id,
    storage_path,
    alt_text,
    sort_order,
    is_cover,
    created_at
  )
`;

const PRODUCT_SELECT_INNER_CATEGORY = `
  *,
  category:categories!inner (
    id,
    name,
    slug,
    is_active
  ),
  product_images (
    id,
    product_id,
    storage_path,
    alt_text,
    sort_order,
    is_cover,
    created_at
  )
`;

const MAX_SEARCH_TERM_LENGTH = 80;

export function sanitizeSearchTerm(raw?: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/[,%()._*\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEARCH_TERM_LENGTH)
    .trim();
}

function normalizeOptionalString(val?: string): string | null {
  const trimmed = val?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

export async function fetchPublicProducts(
  filters: PublicProductFilters = {},
): Promise<PaginatedResult<ProductWithRelations>> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));

  if (!isSupabaseConfigured) {
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }

  const supabase = getSupabaseClient();
  const useInnerCategoryJoin = !filters.categoryId && Boolean(filters.categorySlug);

  let query = useInnerCategoryJoin
    ? supabase
        .from('products')
        .select(PRODUCT_SELECT_INNER_CATEGORY, { count: 'exact' })
        .eq('publication_status', 'published')
    : supabase
        .from('products')
        .select(PRODUCT_SELECT, { count: 'exact' })
        .eq('publication_status', 'published');

  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  } else if (filters.categorySlug) {
    query = query.eq('category.slug', filters.categorySlug).eq('category.is_active', true);
  }

  if (filters.availability && filters.availability !== 'all') {
    query = query.eq('availability_status', filters.availability);
  } else if (filters.includeSold === false) {
    query = query.neq('availability_status', 'sold');
  }

  if (filters.featuredOnly) {
    query = query.eq('is_featured', true);
  }

  const search = sanitizeSearchTerm(filters.search);
  if (search) {
    query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%`);
  }

  switch (filters.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true }).order('published_at', { ascending: false, nullsFirst: false });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false }).order('published_at', { ascending: false, nullsFirst: false });
      break;
    case 'newest':
    default:
      query = query.order('published_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat katalog produk.'));
  }

  const total = count ?? 0;
  return {
    items: (data as ProductWithRelations[]) ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchPublicProductBySlug(slug: string): Promise<ProductWithRelations | null> {
  if (!isSupabaseConfigured || !slug) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('publication_status', 'published')
    .maybeSingle();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat detail produk.'));
  }

  return (data as ProductWithRelations | null) ?? null;
}

export async function fetchAdminProducts(
  filters: AdminProductFilters = {},
): Promise<PaginatedResult<ProductWithRelations>> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 15));
  const supabase = getSupabaseClient();

  let query = supabase.from('products').select(PRODUCT_SELECT, { count: 'exact' });

  if (filters.publicationStatus && filters.publicationStatus !== 'all') {
    query = query.eq('publication_status', filters.publicationStatus);
  }
  if (filters.availabilityStatus && filters.availabilityStatus !== 'all') {
    query = query.eq('availability_status', filters.availabilityStatus);
  }
  if (filters.categoryId && filters.categoryId !== 'all') {
    query = query.eq('category_id', filters.categoryId);
  }

  const search = sanitizeSearchTerm(filters.search);
  if (search) {
    query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%,brand.ilike.%${search}%`);
  }

  switch (filters.sort) {
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'name_asc':
      query = query.order('name', { ascending: true });
      break;
    case 'updated_desc':
    default:
      query = query.order('updated_at', { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat daftar produk admin.'));
  }

  const total = count ?? 0;
  return {
    items: (data as ProductWithRelations[]) ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchAdminProductById(id: string): Promise<ProductWithRelations | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat data produk.'));
  }

  return (data as ProductWithRelations | null) ?? null;
}

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_admin_dashboard_stats');
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat ringkasan dashboard.'));
  }
  return data as AdminDashboardStats;
}

export async function createProduct(values: ProductFormValues): Promise<Product> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat menyimpan produk saat offline.');
  }

  const supabase = getSupabaseClient();
  const payload = {
    category_id: values.category_id,
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    description: values.description.trim(),
    price: Math.round(values.price),
    condition: values.condition,
    brand: normalizeOptionalString(values.brand),
    size: normalizeOptionalString(values.size),
    color: normalizeOptionalString(values.color),
    material: normalizeOptionalString(values.material),
    measurements: normalizeOptionalString(values.measurements),
    publication_status: values.publication_status,
    availability_status: values.availability_status,
    is_featured: values.is_featured,
  };

  const { data, error } = await supabase.from('products').insert(payload).select().single();
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal menambahkan produk.'));
  }
  return data as Product;
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<Product> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui produk saat offline.');
  }

  const supabase = getSupabaseClient();
  const payload = {
    category_id: values.category_id,
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    description: values.description.trim(),
    price: Math.round(values.price),
    condition: values.condition,
    brand: normalizeOptionalString(values.brand),
    size: normalizeOptionalString(values.size),
    color: normalizeOptionalString(values.color),
    material: normalizeOptionalString(values.material),
    measurements: normalizeOptionalString(values.measurements),
    publication_status: values.publication_status,
    availability_status: values.availability_status,
    is_featured: values.is_featured,
  };

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui produk.'));
  }
  return data as Product;
}

export async function updateProductQuickStatus(
  id: string,
  updates: {
    publication_status?: PublicationStatus;
    availability_status?: AvailabilityStatus;
    is_featured?: boolean;
  },
): Promise<Product> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat mengubah status produk saat offline.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui status produk.'));
  }
  return data as Product;
}
