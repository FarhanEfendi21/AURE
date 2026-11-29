import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { mapSupabaseError } from '@/services/error-mapper';
import type { StoreSettingsFormValues } from '@/lib/validators/schemas';
import type { StoreSettings } from '@/types/database';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 'default',
  store_name: 'AURE',
  short_description: 'CURATED PRELOVED GOODS',
  whatsapp_number: '',
  instagram_url: null,
  tiktok_url: null,
  contact_email: null,
  location_label: 'Indonesia',
  show_sold_products: true,
  updated_at: new Date().toISOString(),
};

const PUBLIC_STORE_SETTINGS_SELECT =
  'id, store_name, short_description, instagram_url, tiktok_url, contact_email, location_label, show_sold_products, updated_at' as const;

const AUTH_STORE_SETTINGS_SELECT =
  'id, store_name, short_description, whatsapp_number, instagram_url, tiktok_url, contact_email, location_label, show_sold_products, updated_at' as const;

export async function fetchStoreSettings(includeWhatsApp = false): Promise<StoreSettings> {
  if (!isSupabaseConfigured) {
    return DEFAULT_STORE_SETTINGS;
  }

  const supabase = getSupabaseClient();

  if (includeWhatsApp) {
    const { data, error } = await supabase
      .from('store_settings')
      .select(AUTH_STORE_SETTINGS_SELECT)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(mapSupabaseError(error, 'Gagal memuat informasi toko.'));
    }

    return (data as StoreSettings | null) ?? DEFAULT_STORE_SETTINGS;
  }

  const { data, error } = await supabase
    .from('store_settings')
    .select(PUBLIC_STORE_SETTINGS_SELECT)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memuat informasi toko.'));
  }

  if (!data) {
    return DEFAULT_STORE_SETTINGS;
  }

  return {
    ...(data as Omit<StoreSettings, 'whatsapp_number'>),
    whatsapp_number: '',
  };
}

export async function saveStoreSettings(
  values: StoreSettingsFormValues,
  existingId?: string,
): Promise<StoreSettings> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat menyimpan pengaturan saat offline.');
  }

  const supabase = getSupabaseClient();
  const payload = {
    store_name: values.store_name.trim(),
    short_description: values.short_description.trim(),
    whatsapp_number: values.whatsapp_number,
    instagram_url: values.instagram_url?.trim() || null,
    tiktok_url: values.tiktok_url?.trim() || null,
    contact_email: values.contact_email?.trim() || null,
    location_label: values.location_label?.trim() || null,
    show_sold_products: values.show_sold_products,
  };

  if (existingId && existingId !== 'default') {
    const { data, error } = await supabase
      .from('store_settings')
      .update(payload)
      .eq('id', existingId)
      .select(AUTH_STORE_SETTINGS_SELECT)
      .single();

    if (error) {
      throw new Error(mapSupabaseError(error, 'Gagal memperbarui pengaturan toko.'));
    }
    return data as StoreSettings;
  }

  const { data, error } = await supabase
    .from('store_settings')
    .upsert({ ...payload, singleton_key: true }, { onConflict: 'singleton_key' })
    .select(AUTH_STORE_SETTINGS_SELECT)
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal menyimpan pengaturan toko.'));
  }
  return data as StoreSettings;
}
