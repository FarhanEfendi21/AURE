export type ProductCondition = 'like_new' | 'good' | 'fair';
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type AvailabilityStatus = 'available' | 'reserved' | 'sold';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  condition: ProductCondition;
  brand: string | null;
  size: string | null;
  color: string | null;
  material: string | null;
  measurements: string | null;
  publication_status: PublicationStatus;
  availability_status: AvailabilityStatus;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductWithRelations extends Product {
  category: Pick<Category, 'id' | 'name' | 'slug' | 'is_active'> | null;
  product_images: ProductImage[];
}

export interface StoreSettings {
  id: string;
  store_name: string;
  short_description: string;
  whatsapp_number: string;
  instagram_url: string | null;
  tiktok_url: string | null;
  contact_email: string | null;
  location_label: string | null;
  show_sold_products: boolean;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminDashboardStats {
  total_products: number;
  published_count: number;
  draft_count: number;
  archived_count: number;
  available_count: number;
  reserved_count: number;
  sold_count: number;
  active_categories: number;
}

export type CatalogSortOption = 'newest' | 'price_asc' | 'price_desc';

export interface PublicProductFilters {
  search?: string;
  categorySlug?: string;
  categoryId?: string;
  availability?: AvailabilityStatus | 'all';
  featuredOnly?: boolean;
  includeSold?: boolean;
  sort?: CatalogSortOption;
  page?: number;
  pageSize?: number;
}

export interface AdminProductFilters {
  search?: string;
  publicationStatus?: PublicationStatus | 'all';
  availabilityStatus?: AvailabilityStatus | 'all';
  categoryId?: string | 'all';
  sort?: 'updated_desc' | 'newest' | 'price_asc' | 'price_desc' | 'name_asc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
