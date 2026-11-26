-- ============================================================================
-- Migration 0003: Storefront Customer Profiles & Auto-Provisioning Trigger
-- Keeps admin authorization strictly isolated in private.admin_users.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 100),
  whatsapp_number text CHECK (
    whatsapp_number IS NULL
    OR whatsapp_number = ''
    OR whatsapp_number ~ '^[1-9][0-9]{7,14}$'
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Automatically provision a profile row whenever a new user signs up via Supabase Auth.
-- Runs as SECURITY DEFINER so signup works seamlessly even when email confirmation is enabled.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  raw_name text;
  raw_phone text;
  clean_phone text;
BEGIN
  raw_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Pengguna'
  );
  IF char_length(raw_name) < 2 THEN
    raw_name := 'Pengguna';
  END IF;
  raw_name := left(raw_name, 100);

  raw_phone := regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'whatsapp_number', ''), '[^0-9]', '', 'g');
  IF raw_phone LIKE '0%' THEN
    raw_phone := '62' || substr(raw_phone, 2);
  END IF;

  IF raw_phone ~ '^[1-9][0-9]{7,14}$' THEN
    clean_phone := raw_phone;
  ELSE
    clean_phone := NULL;
  END IF;

  INSERT INTO public.profiles (id, full_name, whatsapp_number)
  VALUES (NEW.id, raw_name, clean_phone)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- Row Level Security: Users can only view & update their own profile.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_admin());

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
