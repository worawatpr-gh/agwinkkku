-- agwinkkku marketplace order/shop hardening
-- Run this SQL in Supabase SQL Editor after the shops + plants.shop_id changes.
-- This migration keeps existing orders and assigns them to the shop that owns their products.

BEGIN;

-- 1) Allow a rejected applicant to apply again, while keeping one active/pending shop per owner.
ALTER TABLE public.shops
  DROP CONSTRAINT IF EXISTS shops_owner_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS shops_one_pending_per_owner_idx
  ON public.shops (owner_id)
  WHERE status = 'pending';

CREATE UNIQUE INDEX IF NOT EXISTS shops_one_approved_per_owner_idx
  ON public.shops (owner_id)
  WHERE status = 'approved';

-- Public marketplace read access: customers/guests can see approved shops and their active products.
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS anyone_can_view_approved_shops ON public.shops;
CREATE POLICY anyone_can_view_approved_shops
ON public.shops
FOR SELECT
TO anon, authenticated
USING (status = 'approved');

ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS anyone_can_view_approved_shop_plants ON public.plants;
CREATE POLICY anyone_can_view_approved_shop_plants
ON public.plants
FOR SELECT
TO anon, authenticated
USING (
  archived = false
  AND shop_id IN (
    SELECT s.id
    FROM public.shops s
    WHERE s.status = 'approved'
  )
);

DROP POLICY IF EXISTS staff_can_view_own_shop_plants ON public.plants;
CREATE POLICY staff_can_view_own_shop_plants
ON public.plants
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR shop_id IN (
    SELECT s.id
    FROM public.shops s
    WHERE s.owner_id = auth.uid()
      AND s.status = 'approved'
  )
);

-- 2) Cart is per-user and per-product. Deduplicate legacy rows before enforcing uniqueness.
WITH ranked AS (
  SELECT ctid,
         ROW_NUMBER() OVER (PARTITION BY user_id, plant_id ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, ctid DESC) AS rn
  FROM public.cart_items
)
DELETE FROM public.cart_items c
USING ranked r
WHERE c.ctid = r.ctid
  AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_plant_uidx
  ON public.cart_items (user_id, plant_id);

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_can_view_own_cart ON public.cart_items;
CREATE POLICY users_can_view_own_cart ON public.cart_items
FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS users_can_insert_own_cart ON public.cart_items;
CREATE POLICY users_can_insert_own_cart ON public.cart_items
FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS users_can_update_own_cart ON public.cart_items;
CREATE POLICY users_can_update_own_cart ON public.cart_items
FOR UPDATE TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS users_can_delete_own_cart ON public.cart_items;
CREATE POLICY users_can_delete_own_cart ON public.cart_items
FOR DELETE TO authenticated USING (user_id = auth.uid());

-- 3) Every order belongs to one shop.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shop_id uuid NULL
    REFERENCES public.shops(id)
    ON DELETE RESTRICT;

-- 4) Backfill the historical orders from their order items -> products -> shops.
UPDATE public.orders o
SET shop_id = p.shop_id
FROM public.order_items oi
JOIN public.plants p ON p.id = oi.plant_id
WHERE oi.order_id = o.id
  AND o.shop_id IS NULL
  AND p.shop_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.order_items oi2
    JOIN public.plants p2 ON p2.id = oi2.plant_id
    WHERE oi2.order_id = o.id
      AND p2.shop_id IS DISTINCT FROM p.shop_id
  );

-- New orders are initially created by the existing create_order() function
-- before order_items exist. The trigger below fills shop_id from the first
-- order item, so shop_id intentionally remains nullable at the DB level.
-- The application/function must always create at least one order item.
CREATE INDEX IF NOT EXISTS orders_shop_id_created_at_idx
  ON public.orders (shop_id, created_at DESC);

-- 5) Whenever create_order inserts order_items, automatically bind the order
--    to the product shop and reject a cart containing products from multiple shops.
CREATE OR REPLACE FUNCTION public.bind_order_shop_from_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_shop_id uuid;
  v_order_shop_id uuid;
BEGIN
  SELECT p.shop_id
  INTO v_shop_id
  FROM public.plants p
  WHERE p.id = NEW.plant_id;

  IF v_shop_id IS NULL THEN
    RAISE EXCEPTION 'สินค้านี้ยังไม่มีร้านค้า: %', NEW.plant_id;
  END IF;

  SELECT o.shop_id
  INTO v_order_shop_id
  FROM public.orders o
  WHERE o.id = NEW.order_id
  FOR UPDATE;

  IF v_order_shop_id IS NULL THEN
    UPDATE public.orders
    SET shop_id = v_shop_id
    WHERE id = NEW.order_id;
  ELSIF v_order_shop_id IS DISTINCT FROM v_shop_id THEN
    RAISE EXCEPTION 'ไม่สามารถสร้างคำสั่งซื้อจากหลายร้านใน Order เดียวได้';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bind_order_shop_from_item ON public.order_items;

CREATE TRIGGER trg_bind_order_shop_from_item
AFTER INSERT ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.bind_order_shop_from_item();

-- 6) Staff can read/update only orders belonging to their approved shop.
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_can_view_own_shop_orders ON public.orders;
CREATE POLICY staff_can_view_own_shop_orders
ON public.orders
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR shop_id IN (
    SELECT s.id
    FROM public.shops s
    WHERE s.owner_id = auth.uid()
      AND s.status = 'approved'
  )
);

DROP POLICY IF EXISTS staff_can_update_own_shop_orders ON public.orders;
CREATE POLICY staff_can_update_own_shop_orders
ON public.orders
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR shop_id IN (
    SELECT s.id
    FROM public.shops s
    WHERE s.owner_id = auth.uid()
      AND s.status = 'approved'
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR shop_id IN (
    SELECT s.id
    FROM public.shops s
    WHERE s.owner_id = auth.uid()
      AND s.status = 'approved'
  )
);

-- 7) order_items must follow the order shop.
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_can_view_order_items_for_own_shop ON public.order_items;
CREATE POLICY staff_can_view_order_items_for_own_shop
ON public.order_items
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (
    SELECT 1
    FROM public.orders o
    JOIN public.shops s ON s.id = o.shop_id
    WHERE o.id = order_items.order_id
      AND s.owner_id = auth.uid()
      AND s.status = 'approved'
  )
);

DROP POLICY IF EXISTS customers_can_view_own_order_items
ON public.order_items;

CREATE POLICY customers_can_view_own_order_items
ON public.order_items
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND o.user_id = auth.uid()
  )
);

-- 8) The existing SECURITY DEFINER completion function must not allow one
--    shop to complete another shop's order.
ALTER FUNCTION public.complete_order(text)
  RENAME TO complete_order_unrestricted;

CREATE OR REPLACE FUNCTION public.complete_order(p_order_id text)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin')
     AND NOT EXISTS (
       SELECT 1
       FROM public.orders o
       JOIN public.shops s ON s.id = o.shop_id
       WHERE o.id = p_order_id
         AND s.owner_id = auth.uid()
         AND s.status = 'approved'
     ) THEN
    RAISE EXCEPTION 'คุณไม่มีสิทธิ์จัดการคำสั่งซื้อนี้';
  END IF;

  SELECT o.*
  INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ไม่พบคำสั่งซื้อ';
  END IF;

  RETURN public.complete_order_unrestricted(p_order_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.complete_order_unrestricted(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_order(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_order(text) TO authenticated;

-- Shop application RPCs are intentionally authenticated-only.
REVOKE EXECUTE ON FUNCTION public.approve_shop_application(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.reject_shop_application(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.approve_shop_application(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_shop_application(uuid) TO authenticated;

COMMIT;
