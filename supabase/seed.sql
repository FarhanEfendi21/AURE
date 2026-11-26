-- ============================================================================
-- Local Development Seed (DO NOT run with dummy data in production!)
-- Sets initial store_settings singleton and 6 baseline categories (OD-02).
-- ============================================================================

INSERT INTO public.store_settings (
  store_name,
  short_description,
  whatsapp_number,
  instagram_url,
  tiktok_url,
  contact_email,
  location_label,
  show_sold_products
)
VALUES (
  'AURE',
  'CURATED PRELOVED GOODS',
  '6281234567890',
  'https://instagram.com/aure.preloved',
  'https://tiktok.com/@aure.preloved',
  'halo@aurepreloved.id',
  'Jakarta Selatan',
  true
)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.categories (name, slug, description, sort_order, is_active)
VALUES
  ('Atasan', 'atasan', 'Kemeja, blus, kaus, dan rajut pilihan dengan kondisi terkurasi.', 1, true),
  ('Luaran', 'luaran', 'Blazer, jaket, kardigan, dan mantel untuk berbagai gaya.', 2, true),
  ('Bawahan', 'bawahan', 'Celana bahan, denim, dan rok siap pakai.', 3, true),
  ('Tas', 'tas', 'Tas harian, tote, dan crossbody terkurasi.', 4, true),
  ('Sepatu', 'sepatu', 'Sepatu kasual dan formal dengan detail kondisi jelas.', 5, true),
  ('Aksesori', 'aksesori', 'Syal, ikat pinggang, kacamata, dan pelengkap gaya lainnya.', 6, true)
ON CONFLICT (slug) DO NOTHING;
