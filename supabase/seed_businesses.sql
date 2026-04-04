-- ==========================================
-- 1. FORCE THE SCHEMA UPDATE (Justice for the Geese)
-- ==========================================
DO $$ 
BEGIN
  -- Rename ducks table to geese if it exists
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ducks') THEN
    ALTER TABLE public.ducks RENAME TO geese;
  END IF;

  -- Rename duck_theme to goose_theme in eggs
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name='eggs' AND column_name='duck_theme') THEN
    ALTER TABLE public.eggs RENAME COLUMN duck_theme TO goose_theme;
  END IF;

  -- Rename duck_id in activity_log
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name='activity_log' AND column_name='duck_id') THEN
    ALTER TABLE public.activity_log RENAME COLUMN duck_id TO goose_id;
  END IF;

  -- Rename duck_id in gallery
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name='gallery' AND column_name='duck_id') THEN
    ALTER TABLE public.gallery RENAME COLUMN duck_id TO goose_id;
  END IF;
END $$;


-- ==========================================
-- 2. CLEAR OLD DATA (Start Fresh)
-- ==========================================
DELETE FROM public.businesses;


-- ==========================================
-- 3. INSERT THE AUSTIN BUSINESSES & EGGS
-- ==========================================
DO $$
DECLARE
  -- 🔴 PASTE YOUR USER ID IN THE QUOTES BELOW 🔴
  my_user_id uuid := '792ba0ac-c686-40fd-a9ef-fcdc8d89f1f2'; 
  
  biz_merit uuid := uuid_generate_v4();
  biz_twohands uuid := uuid_generate_v4();
  biz_books uuid := uuid_generate_v4();
  biz_miranda uuid := uuid_generate_v4();
  biz_mueller uuid := uuid_generate_v4();
  biz_thrift uuid := uuid_generate_v4();
  biz_tower uuid := uuid_generate_v4();
  biz_taco uuid := uuid_generate_v4();
BEGIN
  -- Create the distinct Businesses WITH their descriptions
  INSERT INTO public.businesses (id, owner_id, name, city, description) VALUES
  (biz_merit, my_user_id, 'Merit Coffee', 'Austin', 'Premium coffee shop in the Seaholm Power Plant district serving craft espresso.'),
  (biz_twohands, my_user_id, 'Two Hands', 'Austin', 'Australian-style cafe on South Congress offering fresh, community-focused food and coffee.'),
  (biz_books, my_user_id, 'First Light Books', 'Austin', 'Independent bookstore and cafe serving pastries, coffee, and wine.'),
  (biz_miranda, my_user_id, 'Miranda Bennett Studio', 'Austin', 'Sustainable, plant-dyed apparel brand designing zero-waste clothing in Austin.'),
  (biz_mueller, my_user_id, 'Mueller Farmers Market', 'Austin', 'Voted Austin''s favorite farmers market, featuring local vendors, farmers, and artisans every Sunday.'),
  (biz_thrift, my_user_id, 'Top Drawer Thrift', 'Austin', 'Beloved Austin thrift store supporting a local hospice, filled with vintage clothing and eclectic finds.'),
  (biz_tower, my_user_id, 'UT Austin Tower', 'Austin', 'The iconic 307-foot main building of the University of Texas at Austin.'),
  (biz_taco, my_user_id, 'Torchys Tacos', 'Austin', 'Austin-born chain serving creative, award-winning breakfast and street tacos.');

  -- Insert the eggs and link them to the specific businesses
  INSERT INTO public.eggs (business_id, location, label, goose_theme, min_points, max_points, radius_m) VALUES
  (biz_merit, st_point(-97.7522, 30.2670), 'Seaholm Egg', 'Caffeine Addict', 5, 20, 50),
  (biz_twohands, st_point(-97.7494, 30.2515), 'SoCo Egg', 'Aussie Brunch', 10, 30, 50),
  (biz_books, st_point(-97.7274, 30.2687), 'Eastside Book Egg', 'Bookworm', 15, 45, 50),
  (biz_miranda, st_point(-97.7262, 30.2686), 'Studio Egg', 'Fashionista', 20, 60, 50),
  (biz_mueller, st_point(-97.7020, 30.2972), 'Market Egg', 'Organic Farmer', 25, 100, 150),
  (biz_thrift, st_point(-97.7155, 30.3166), 'Vintage Egg', 'Vintage Thrifter', 15, 50, 50),
  (biz_tower, st_point(-97.7394, 30.2862), 'Longhorn Egg', 'University', 20, 100, 150),
  (biz_taco, st_point(-97.7523, 30.2435), 'Spicy Egg', 'Taco Chef', 15, 75, 50);
END $$;


-- ==========================================
-- 4. UPDATE THE API FUNCTION (To join the Business Description)
-- ==========================================
DROP FUNCTION IF EXISTS public.get_nearby_eggs(double precision, double precision, integer);

CREATE OR REPLACE FUNCTION public.get_nearby_eggs(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 5000
)
RETURNS TABLE (
  id uuid,
  business_id uuid,
  biz_name text,          
  biz_description text,   
  label text,             
  goose_theme text,
  min_points integer,
  max_points integer,
  radius_m integer,
  distance_m double precision,
  lat double precision,
  lng double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    e.id,
    e.business_id,
    b.name AS biz_name,               
    b.description AS biz_description, 
    e.label,
    e.goose_theme,
    e.min_points,
    e.max_points,
    e.radius_m,
    st_distance(e.location, st_point(p_lng, p_lat)::geography) AS distance_m,
    st_y(e.location::geometry) AS lat,
    st_x(e.location::geometry) AS lng
  FROM public.eggs e
  JOIN public.businesses b ON e.business_id = b.id  
  WHERE
    e.is_active = true
    AND (e.expires_at IS NULL OR e.expires_at > now())
    AND st_dwithin(
      e.location,
      st_point(p_lng, p_lat)::geography,
      p_radius_m
    )
  ORDER BY distance_m;
$$;