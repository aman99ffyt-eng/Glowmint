-- =============================================================================
-- Kora Studio E-Commerce: Complete Supabase Schema, Triggers & RLS Policies
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CHECK (role IN ('super_admin', 'staff', 'customer')),
  permissions JSONB NOT NULL DEFAULT '{
    "can_manage_complaints": false,
    "can_manage_products": false,
    "can_moderate_reviews": false
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT,
  phone TEXT,
  full_name TEXT NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '{
    "can_manage_complaints": false,
    "can_manage_products": false,
    "can_moderate_reviews": false
  }'::jsonb,
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT staff_invites_contact_required CHECK (
    COALESCE(NULLIF(TRIM(email), ''), NULLIF(TRIM(phone), '')) IS NOT NULL
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_invites_email
  ON public.staff_invites (LOWER(email)) WHERE email IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_invites_phone
  ON public.staff_invites (phone) WHERE phone IS NOT NULL AND phone <> '';

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Apparel',
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_price NUMERIC(10, 2) CHECK (compare_price IS NULL OR compare_price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_is_live ON public.products (is_live);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_name TEXT NOT NULL,
  reviewer_location TEXT NOT NULL DEFAULT '',
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT TRUE,
  is_admin_seeded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews (product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews (created_at DESC);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  payment_gateway TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded')),
  order_status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (order_status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  shipping_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'working', 'resolved')),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON public.complaints (user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_order_id ON public.complaints (order_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints (status);
CREATE INDEX IF NOT EXISTS idx_complaints_assigned_staff ON public.complaints (assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_invites_invited_by ON public.staff_invites (invited_by);

CREATE TABLE IF NOT EXISTS public.payment_gateways (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway_code TEXT NOT NULL UNIQUE
    CHECK (gateway_code IN ('razorpay', 'cashfree', 'freepay_phonepe', 'manual_upi')),
  display_name TEXT NOT NULL,
  api_key TEXT NOT NULL DEFAULT '',
  secret_key TEXT NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.payment_gateways (gateway_code, display_name, api_key, secret_key, is_enabled)
VALUES
  ('razorpay', 'Razorpay (Cards, UPI, NetBanking)', '', '', FALSE),
  ('cashfree', 'Cashfree Payments', '', '', FALSE),
  ('freepay_phonepe', 'FreePay / PhonePe UPI', '', '', FALSE),
  ('manual_upi', 'Manual UPI Transfer', '', '', FALSE)
ON CONFLICT (gateway_code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. UTILITY & TRIGGER FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payment_gateways_updated_at ON public.payment_gateways;
CREATE TRIGGER trg_payment_gateways_updated_at
  BEFORE UPDATE ON public.payment_gateways
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- First registered user => super_admin; matching invite => staff; else customer
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_any_profile BOOLEAN;
  v_invite RECORD;
  v_full_name TEXT;
  v_email TEXT;
  v_phone TEXT;
  v_role TEXT := 'customer';
  v_permissions JSONB := '{
    "can_manage_complaints": false,
    "can_manage_products": false,
    "can_moderate_reviews": false
  }'::jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(734918273);

  v_email := NULLIF(TRIM(LOWER(COALESCE(NEW.email, ''))), '');
  v_phone := NULLIF(TRIM(COALESCE(NEW.phone, '')), '');
  v_full_name := COALESCE(
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'name', '')), ''),
    SPLIT_PART(COALESCE(v_email, ''), '@', 1),
    v_phone,
    ''
  );

  SELECT EXISTS (SELECT 1 FROM public.profiles) INTO v_has_any_profile;

  IF NOT v_has_any_profile THEN
    v_role := 'super_admin';
    v_permissions := '{
      "can_manage_complaints": true,
      "can_manage_products": true,
      "can_moderate_reviews": true
    }'::jsonb;
  ELSE
    SELECT * INTO v_invite
    FROM public.staff_invites
    WHERE (v_email IS NOT NULL AND LOWER(email) = v_email)
       OR (v_phone IS NOT NULL AND phone = v_phone)
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
      v_role := 'staff';
      v_permissions := v_invite.permissions;
      IF v_full_name = '' AND v_invite.full_name <> '' THEN
        v_full_name := v_invite.full_name;
      END IF;
      DELETE FROM public.staff_invites WHERE id = v_invite.id;
    END IF;
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, email, role, permissions)
  VALUES (NEW.id, v_full_name, v_phone, v_email, v_role, v_permissions)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-super-admins from escalating their own role or permissions
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO v_caller_role FROM public.profiles WHERE id = (SELECT auth.uid());

  IF v_caller_role IS DISTINCT FROM 'super_admin' THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.permissions IS DISTINCT FROM OLD.permissions THEN
      RAISE EXCEPTION 'Only super admins may modify roles or permissions';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_profile_role_escalation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- -----------------------------------------------------------------------------
-- 3. RLS HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role IN ('super_admin', 'staff')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(perm_key TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND (
        role = 'super_admin'
        OR (
          role = 'staff'
          AND COALESCE((permissions ->> perm_key)::boolean, FALSE) = TRUE
        )
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff_or_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_permission(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(TEXT) TO authenticated;

-- Secret-safe public RPC returning ONLY enabled payment gateway codes & labels
CREATE OR REPLACE FUNCTION public.get_enabled_payment_gateways()
RETURNS TABLE (
  gateway_code TEXT,
  display_name TEXT,
  upi_id TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    gateway_code,
    display_name,
    CASE WHEN gateway_code = 'manual_upi' THEN api_key ELSE '' END AS upi_id
  FROM public.payment_gateways
  WHERE is_enabled = TRUE
  ORDER BY
    CASE gateway_code
      WHEN 'razorpay' THEN 1
      WHEN 'cashfree' THEN 2
      WHEN 'freepay_phonepe' THEN 3
      WHEN 'manual_upi' THEN 4
      ELSE 5
    END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_enabled_payment_gateways() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_enabled_payment_gateways() TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. EXPLICIT DATA API GRANTS
-- -----------------------------------------------------------------------------

GRANT SELECT ON public.products, public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products, public.reviews TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_invites TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.complaints TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_gateways TO authenticated;

-- -----------------------------------------------------------------------------
-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_gateways ENABLE ROW LEVEL SECURITY;

-- 5.1 Profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR public.is_super_admin()
    OR public.has_permission('can_manage_complaints')
  );

DROP POLICY IF EXISTS "profiles_update_own_or_super_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_super_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_super_admin())
  WITH CHECK (id = (SELECT auth.uid()) OR public.is_super_admin());

-- 5.2 Staff Invites (Super Admin only)
DROP POLICY IF EXISTS "staff_invites_super_admin_all" ON public.staff_invites;
CREATE POLICY "staff_invites_super_admin_all"
  ON public.staff_invites FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 5.3 Products
DROP POLICY IF EXISTS "products_select_live_public" ON public.products;
DROP POLICY IF EXISTS "products_select_live_or_manager" ON public.products;
CREATE POLICY "products_select_live_public"
  ON public.products FOR SELECT
  TO anon
  USING (is_live = TRUE);

CREATE POLICY "products_select_live_or_manager"
  ON public.products FOR SELECT
  TO authenticated
  USING (
    is_live = TRUE
    OR public.has_permission('can_manage_products')
    OR public.has_permission('can_moderate_reviews')
  );

DROP POLICY IF EXISTS "products_insert_manager" ON public.products;
CREATE POLICY "products_insert_manager"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (public.has_permission('can_manage_products'));

DROP POLICY IF EXISTS "products_update_manager" ON public.products;
CREATE POLICY "products_update_manager"
  ON public.products FOR UPDATE
  TO authenticated
  USING (public.has_permission('can_manage_products'))
  WITH CHECK (public.has_permission('can_manage_products'));

DROP POLICY IF EXISTS "products_delete_manager" ON public.products;
CREATE POLICY "products_delete_manager"
  ON public.products FOR DELETE
  TO authenticated
  USING (public.has_permission('can_manage_products'));

-- 5.4 Reviews
DROP POLICY IF EXISTS "reviews_select_live_public" ON public.reviews;
DROP POLICY IF EXISTS "reviews_select_public_or_moderator" ON public.reviews;
CREATE POLICY "reviews_select_live_public"
  ON public.reviews FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = reviews.product_id AND p.is_live = TRUE
    )
  );

CREATE POLICY "reviews_select_public_or_moderator"
  ON public.reviews FOR SELECT
  TO authenticated
  USING (
    public.has_permission('can_moderate_reviews')
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = reviews.product_id AND p.is_live = TRUE
    )
  );

DROP POLICY IF EXISTS "reviews_insert_customer_or_moderator" ON public.reviews;
CREATE POLICY "reviews_insert_customer_or_moderator"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_permission('can_moderate_reviews')
    OR (
      user_id = (SELECT auth.uid())
      AND is_admin_seeded = FALSE
      AND EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = reviews.product_id AND p.is_live = TRUE
      )
    )
  );

DROP POLICY IF EXISTS "reviews_update_moderator" ON public.reviews;
CREATE POLICY "reviews_update_moderator"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (public.has_permission('can_moderate_reviews'))
  WITH CHECK (public.has_permission('can_moderate_reviews'));

DROP POLICY IF EXISTS "reviews_delete_moderator" ON public.reviews;
CREATE POLICY "reviews_delete_moderator"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (public.has_permission('can_moderate_reviews'));

-- 5.5 Orders
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin"
  ON public.orders FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
    OR public.has_permission('can_manage_complaints')
  );

DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
CREATE POLICY "orders_insert_own"
  ON public.orders FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "orders_update_super_admin" ON public.orders;
CREATE POLICY "orders_update_super_admin"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 5.6 Complaints
DROP POLICY IF EXISTS "complaints_select_own_or_staff" ON public.complaints;
CREATE POLICY "complaints_select_own_or_staff"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.has_permission('can_manage_complaints')
  );

DROP POLICY IF EXISTS "complaints_insert_own_order" ON public.complaints;
CREATE POLICY "complaints_insert_own_order"
  ON public.complaints FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = complaints.order_id AND o.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "complaints_update_staff" ON public.complaints;
CREATE POLICY "complaints_update_staff"
  ON public.complaints FOR UPDATE
  TO authenticated
  USING (public.has_permission('can_manage_complaints'))
  WITH CHECK (public.has_permission('can_manage_complaints'));

-- 5.7 Payment Gateways (STRICTLY Super Admin only - secrets never exposed)
DROP POLICY IF EXISTS "payment_gateways_super_admin_all" ON public.payment_gateways;
CREATE POLICY "payment_gateways_super_admin_all"
  ON public.payment_gateways FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
