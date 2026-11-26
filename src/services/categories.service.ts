import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { mapSupabaseError } from '@/services/error-mapper';
import type { CategoryFormValues } from '@/lib/validators/schemas';
import type { Category } from '@/types/database';

export async function fetchPublicCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat daftar kategori.'));
  }
  return (data as Category[]) ?? [];
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  if (!isSupabaseConfigured || !slug) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat kategori.'));
  }
  return (data as Category | null) ?? null;
}

export async function fetchAdminCategories(): Promise<Category[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat daftar kategori admin.'));
  }
  return (data as Category[]) ?? [];
}

export async function createCategory(values: CategoryFormValues): Promise<Category> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat menambahkan kategori saat offline.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      description: values.description?.trim() || null,
      sort_order: Math.round(values.sort_order),
      is_active: values.is_active,
    })
    .select()
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal menambahkan kategori.'));
  }
  return data as Category;
}

export async function updateCategory(id: string, values: CategoryFormValues): Promise<Category> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui kategori saat offline.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .update({
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      description: values.description?.trim() || null,
      sort_order: Math.round(values.sort_order),
      is_active: values.is_active,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui kategori.'));
  }
  return data as Category;
}

export async function toggleCategoryActive(id: string, isActive: boolean): Promise<Category> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat mengubah status kategori saat offline.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mengubah status kategori.'));
  }
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat menghapus kategori saat offline.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal menghapus kategori.'));
  }
}
