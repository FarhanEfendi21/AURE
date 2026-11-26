import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const PRODUCT_IMAGES_BUCKET = 'product-images';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  clientInstance = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export function getSupabaseClient(): SupabaseClient {
  if (!clientInstance) {
    throw new Error(
      'Konfigurasi Supabase belum diisi. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di file .env.local.',
    );
  }
  return clientInstance;
}

export const supabase = clientInstance;

export function getPublicImageUrl(storagePath: string): string {
  if (!storagePath) return '';
  if (/^https?:\/\//i.test(storagePath) || storagePath.startsWith('/')) {
    return storagePath;
  }
  if (!clientInstance) {
    return '';
  }
  const { data } = clientInstance.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}
