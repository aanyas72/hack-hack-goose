-- ============================================================
-- Goose Egg Hunt App — Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================

create extension if not exists postgis;       -- egg location queries
create extension if not exists pg_cron;       -- leaderboard refresh
create extension if not exists "uuid-ossp";   -- uuid_generate_v4()


-- ============================================================
-- ENUMS
-- ============================================================

create type friendship_status as enum ('pending', 'accepted', 'blocked');
create type event_type as enum (
  'egg_unlocked',
  'review_submitted',
  'points_bonus',
  'friend_added',
  'goose_generated'
);


-- ============================================================
-- USERS
-- Extends Supabase auth.users
-- ============================================================

create table public.users (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null,
  username      text unique not null,
  city          text,
  total_points  integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.users is 'Public profile data for each authenticated user.';


-- ============================================================
-- BUSINESSES
-- Local businesses / pop-ups that place eggs
-- ============================================================

create table public.businesses (
  id           uuid primary key default uuid_generate_v4(),
  owner_id     uuid not null references public.users (id) on delete cascade,
  name         text not null,
  description  text,
  city         text not null,
  created_at   timestamptz not null default now()
);

comment on table public.businesses is 'Businesses and pop-ups that can place egg pins on the map.';


-- ============================================================
-- EGGS
-- Geo-located collectible eggs placed by businesses
-- ============================================================

create table public.eggs (
  id           uuid primary key default uuid_generate_v4(),
  business_id  uuid not null references public.businesses (id) on delete cascade,
  location     geography(point, 4326) not null,   -- PostGIS point
  label        text,                               -- e.g. "Spicy Ramen Egg"
  goose_theme   text,                               -- prompt seed for AI goose
  radius_mi     integer not null default 50,        -- unlock radius in miles
  created_at   timestamptz not null default now()
);

comment on table public.eggs is 'Geo-located egg pins. location is a PostGIS geography point.';

-- Spatial index for fast nearby lookups
create index eggs_location_idx on public.eggs using gist (location);


-- ============================================================
-- EGG UNLOCKS
-- One row per user per egg (idempotent via unique constraint)
-- Eggs that a user has unlocked
-- ============================================================

create table public.egg_unlocks (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  egg_id       uuid not null references public.eggs (id) on delete cascade,
  points       integer not null,                  -- randomised at unlock time
  unlocked_at  timestamptz not null default now(),
  unique (user_id, egg_id)                        -- prevents double-unlock
);

comment on table public.egg_unlocks is 'Records each egg a user has unlocked. (user_id, egg_id) is unique.';

create index egg_unlocks_user_idx on public.egg_unlocks (user_id);
create index egg_unlocks_egg_idx  on public.egg_unlocks (egg_id);


-- ============================================================
-- GEESE
-- Personalised goose asset generated per unlock
-- ============================================================

create table public.geese (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  egg_id       uuid not null references public.eggs (id) on delete cascade,
  unlock_id    uuid not null references public.egg_unlocks (id) on delete cascade,
  asset_url    text not null,                     -- Supabase Storage URL
  created_at   timestamptz not null default now(),
  unique (user_id, egg_id)
);

comment on table public.geese is 'Goose image linked to each egg unlock.';

create index goose_user_idx on public.geese (user_id);


-- ============================================================
-- GALLERY
-- Ordered collection of geese shown in the user's profile pond
-- ============================================================

create table public.gallery (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  goose_id      uuid not null references public.geese (id) on delete cascade,
  display_order integer not null default 0,       -- user can reorder
  added_at     timestamptz not null default now(),
  unique (user_id, goose_id)
);

comment on table public.gallery is 'Ordered goose display gallery per user (the pond).';

create index gallery_user_idx on public.gallery (user_id, display_order);


-- ============================================================
-- REVIEWS
-- Optional review after unlock — doubles the points
-- ============================================================

create table public.reviews (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  egg_id       uuid not null references public.eggs (id) on delete cascade,
  unlock_id    uuid not null references public.egg_unlocks (id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  body         text,
  image_url    text,                               -- optional review image
  bonus_points integer not null default 0,        -- = base points (doubling)
  submitted_at timestamptz not null default now(),
  unique (user_id, egg_id)                        -- one review per egg
);

comment on table public.reviews is 'User reviews submitted after unlocking an egg. Triggers point doubling.';

create index reviews_egg_idx  on public.reviews (egg_id);
create index reviews_user_idx on public.reviews (user_id);


-- ============================================================
-- FRIENDSHIPS
-- Bidirectional — always store with user_id_a < user_id_b
-- ============================================================

create table public.friendships (
  id         uuid primary key default uuid_generate_v4(),
  user_id_a  uuid not null references public.users (id) on delete cascade,
  user_id_b  uuid not null references public.users (id) on delete cascade,
  created_by uuid not null references public.users (id),  -- who sent the request
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id_a, user_id_b),
  check (user_id_a < user_id_b)                           -- enforce canonical ordering
);

comment on table public.friendships is 'Bidirectional friendships. Always stored with user_id_a < user_id_b.';

create index friendships_a_idx on public.friendships (user_id_a, status);
create index friendships_b_idx on public.friendships (user_id_b, status);


-- ============================================================
-- LEADERBOARD
-- Materialised cache — refreshed by pg_cron or DB trigger
-- ============================================================

create table public.leaderboard (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  city         text,                               -- null = global
  total_points integer not null default 0,
  rank         integer,
  updated_at   timestamptz not null default now(),
  unique (user_id, city)
);

comment on table public.leaderboard is 'Cached leaderboard rows per user per city (null city = global).';

create index leaderboard_city_idx   on public.leaderboard (city, total_points desc);
create index leaderboard_points_idx on public.leaderboard (total_points desc);


-- ============================================================
-- ACTIVITY LOG
-- Feed source for social page and "recent activity" on profile
-- ============================================================

create table public.activity_log (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references public.users (id) on delete cascade,
  event      event_type not null,
  egg_id     uuid references public.eggs (id) on delete set null,
  goose_id   uuid references public.geese (id) on delete set null,
  meta       jsonb,                                -- flexible payload
  created_at timestamptz not null default now()
);

comment on table public.activity_log is 'Append-only event log. Powers the social feed and profile activity scroll.';

create index activity_log_user_idx   on public.activity_log (user_id, created_at desc);
create index activity_log_created_idx on public.activity_log (created_at desc);


-- ============================================================
-- REWARDS & USER REWARDS
-- Tiers unlocked when total_points reaches points_required (see trigger below)
-- ============================================================

create table public.rewards (
  id              uuid primary key default uuid_generate_v4(),
  title           text not null,
  description     text,
  points_required integer not null,
  icon            text,
  color           text not null,
  text_color      text not null,
  created_at      timestamptz not null default now()
);

comment on table public.rewards is 'Point tiers for in-app perks; ordered by points_required.';

create index rewards_points_idx on public.rewards using btree (points_required);

create table public.user_rewards (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users (id) on delete cascade,
  reward_id    uuid not null references public.rewards (id) on delete cascade,
  unlocked_at  timestamptz not null default now(),
  redeemed_at  timestamptz,
  unique (user_id, reward_id)
);

comment on table public.user_rewards is 'Rows inserted when a user crosses each reward threshold.';

create index user_rewards_user_idx on public.user_rewards using btree (user_id);
create index user_rewards_reward_idx on public.user_rewards using btree (reward_id);
create index user_rewards_unlocked_idx
  on public.user_rewards using btree (user_id, unlocked_at desc);

-- When total_points increases, grant every tier at or below the new total (idempotent)
create or replace function public.sync_user_rewards_on_points()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.total_points is distinct from old.total_points then
    insert into public.user_rewards (user_id, reward_id)
    select new.id, r.id
    from public.rewards r
    where r.points_required <= new.total_points
    on conflict (user_id, reward_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger trg_sync_user_rewards
after update of total_points on public.users
for each row
execute function public.sync_user_rewards_on_points();


-- ============================================================
-- HELPER: get friend ids for a given user
-- Used in RLS policies and feed queries
-- ============================================================

create or replace function public.get_friend_ids(p_user_id uuid)
returns setof uuid
language sql
stable
security definer
as $$
  select case
    when user_id_a = p_user_id then user_id_b
    else user_id_a
  end
  from public.friendships
  where (user_id_a = p_user_id or user_id_b = p_user_id)
    and status = 'accepted';
$$;


-- ============================================================
-- HELPER: nearby eggs (PostGIS)
-- Returns active eggs within radius_m of a given lat/lng
-- Used to determine the number of nearby pins that appear on the screen
-- ============================================================

create or replace function public.get_nearby_eggs(
  p_lat  double precision,
  p_lng  double precision,
  p_radius_m integer default 500
)
returns table (
  id          uuid,
  business_id uuid,
  label       text,
  goose_theme text,
  min_points  integer,
  max_points  integer,
  radius_m    integer,
  distance_m  double precision
)
language sql
stable
security definer
as $$
  select
    e.id,
    e.business_id,
    e.label,
    e.goose_theme,
    e.min_points,
    e.max_points,
    e.radius_m,
    st_distance(e.location, st_point(p_lng, p_lat)::geography) as distance_m
  from public.eggs e
  where
    e.is_active = true
    and (e.expires_at is null or e.expires_at > now())
    and st_dwithin(
      e.location,
      st_point(p_lng, p_lat)::geography,
      p_radius_m
    )
  order by distance_m;
$$;


-- ============================================================
-- HELPER: unlock an egg (called from edge function)
-- Atomic: records unlock, awards points, logs activity
-- Returns awarded points or 0 if already unlocked
-- ============================================================

create or replace function public.unlock_egg(
  p_user_id uuid,
  p_egg_id  uuid
)
returns integer   -- points awarded (0 = already unlocked)
language plpgsql
security definer
as $$
declare
  v_egg        public.eggs%rowtype;
  v_points     integer;
  v_unlock_id  uuid;
begin
  -- Fetch egg
  select * into v_egg from public.eggs where id = p_egg_id and is_active = true;
  if not found then
    raise exception 'Egg not found or inactive';
  end if;

  -- Check radius (caller's edge function already validates GPS, this is belt-and-suspenders)
  -- Randomise points
  v_points := floor(random() * (v_egg.max_points - v_egg.min_points + 1) + v_egg.min_points)::integer;

  -- Insert unlock (unique constraint silently aborts if already unlocked)
  insert into public.egg_unlocks (user_id, egg_id, points)
  values (p_user_id, p_egg_id, v_points)
  on conflict (user_id, egg_id) do nothing
  returning id into v_unlock_id;

  if v_unlock_id is null then
    return 0;   -- already unlocked
  end if;

  -- Increment user total
  update public.users set total_points = total_points + v_points where id = p_user_id;

  -- Log activity
  insert into public.activity_log (user_id, event, egg_id, meta)
  values (p_user_id, 'egg_unlocked', p_egg_id, jsonb_build_object('points', v_points));

  return v_points;
end;
$$;


-- ============================================================
-- HELPER: submit review + award bonus points
-- ============================================================

create or replace function public.submit_review(
  p_user_id  uuid,
  p_egg_id   uuid,
  p_rating   smallint,
  p_body     text default null
)
returns integer   -- bonus points awarded
language plpgsql
security definer
as $$
declare
  v_unlock   public.egg_unlocks%rowtype;
  v_bonus    integer;
begin
  -- Must have unlocked this egg
  select * into v_unlock
  from public.egg_unlocks
  where user_id = p_user_id and egg_id = p_egg_id;

  if not found then
    raise exception 'User has not unlocked this egg';
  end if;

  v_bonus := v_unlock.points;  -- doubling = same amount as base

  insert into public.reviews (user_id, egg_id, unlock_id, rating, body, bonus_points)
  values (p_user_id, p_egg_id, v_unlock.id, p_rating, p_body, v_bonus)
  on conflict (user_id, egg_id) do nothing;

  if not found then
    return 0;  -- already reviewed
  end if;

  -- Award bonus
  update public.users set total_points = total_points + v_bonus where id = p_user_id;

  -- Log activity
  insert into public.activity_log (user_id, event, egg_id, meta)
  values (p_user_id, 'review_submitted', p_egg_id, jsonb_build_object('bonus', v_bonus));

  return v_bonus;
end;
$$;


-- ============================================================
-- LEADERBOARD REFRESH FUNCTION
-- ============================================================

create or replace function public.refresh_leaderboard()
returns void
language plpgsql
security definer
as $$
begin
  -- Global leaderboard
  insert into public.leaderboard (user_id, city, total_points, rank, updated_at)
  select
    u.id,
    null,
    u.total_points,
    rank() over (order by u.total_points desc),
    now()
  from public.users u
  on conflict (user_id, city) do update
    set total_points = excluded.total_points,
        rank         = excluded.rank,
        updated_at   = now();

  -- Per-city leaderboard
  insert into public.leaderboard (user_id, city, total_points, rank, updated_at)
  select
    u.id,
    u.city,
    u.total_points,
    rank() over (partition by u.city order by u.total_points desc),
    now()
  from public.users u
  where u.city is not null
  on conflict (user_id, city) do update
    set total_points = excluded.total_points,
        rank         = excluded.rank,
        updated_at   = now();
end;
$$;

-- Schedule leaderboard refresh every 5 minutes
select cron.schedule(
  'refresh-leaderboard',
  '*/5 * * * *',
  $$ select public.refresh_leaderboard(); $$
);


-- ============================================================
-- TRIGGER: auto-add goose to gallery after insert
-- ============================================================

create or replace function public.auto_add_to_gallery()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.gallery (user_id, goose_id, display_order)
  values (
    new.user_id,
    new.id,
    (select coalesce(max(display_order), 0) + 1 from public.gallery where user_id = new.user_id)
  )
  on conflict (user_id, goose_id) do nothing;

  -- Log goose activity
  insert into public.activity_log (user_id, event, egg_id, goose_id)
  values (new.user_id, 'goose_generated', new.egg_id, new.id);

  return new;
end;
$$;

create trigger trg_auto_add_to_gallery
after insert on public.geese
for each row execute function public.auto_add_to_gallery();


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.users       enable row level security;
alter table public.businesses  enable row level security;
alter table public.eggs        enable row level security;
alter table public.egg_unlocks enable row level security;
alter table public.geese       enable row level security;
alter table public.gallery     enable row level security;
alter table public.reviews     enable row level security;
alter table public.friendships enable row level security;
alter table public.leaderboard enable row level security;
alter table public.activity_log enable row level security;
alter table public.rewards enable row level security;
alter table public.user_rewards enable row level security;


-- users: read own + any public profile; write own only
create policy "users: read own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "users: read any profile (username lookup)"
  on public.users for select
  using (true);   -- profiles are public; restrict fields via views if needed

create policy "users: update own profile"
  on public.users for update
  using (auth.uid() = id);

-- egg_unlocks: users see own unlocks
create policy "egg_unlocks: own only"
  on public.egg_unlocks for all
  using (auth.uid() = user_id);


-- geese: users see own; friends see each other's
create policy "geese: own"
  on public.geese for select
  using (auth.uid() = user_id);

create policy "geese: friends can view"
  on public.geese for select
  using (user_id in (select public.get_friend_ids(auth.uid())));


-- gallery: own + friends view
create policy "gallery: own"
  on public.gallery for all
  using (auth.uid() = user_id);

create policy "gallery: friends view"
  on public.gallery for select
  using (user_id in (select public.get_friend_ids(auth.uid())));


-- reviews: public read; own write
create policy "reviews: public read"
  on public.reviews for select
  using (true);

create policy "reviews: own write"
  on public.reviews for insert
  with check (auth.uid() = user_id);


-- friendships: users see their own friendships
create policy "friendships: participant read"
  on public.friendships for select
  using (auth.uid() = user_id_a or auth.uid() = user_id_b);

create policy "friendships: insert request"
  on public.friendships for insert
  with check (auth.uid() = created_by);

create policy "friendships: update (accept/block)"
  on public.friendships for update
  using (auth.uid() = user_id_a or auth.uid() = user_id_b);


-- leaderboard: public read
create policy "leaderboard: public read"
  on public.leaderboard for select
  using (true);


-- rewards: catalog is public read
create policy "rewards: public read"
  on public.rewards for select
  using (true);


-- user_rewards: users read their own unlocks (inserts via DB trigger on point changes)
create policy "user_rewards: own select"
  on public.user_rewards for select
  using (auth.uid() = user_id);


-- activity_log: own + friends
create policy "activity_log: own"
  on public.activity_log for select
  using (auth.uid() = user_id);

create policy "activity_log: friends feed"
  on public.activity_log for select
  using (user_id in (select public.get_friend_ids(auth.uid())));


-- ============================================================
-- TRIGGER: create user profile on signup
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.users (id, display_name, username, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', 'Goose Hunter'),
    coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
    new.raw_user_meta_data->>'city'
  );
  return new;
end;
$$;

create trigger trg_on_signup
after insert on auth.users
for each row execute function public.handle_new_user();


-- ============================================================
-- STORAGE BUCKETS
-- Run after enabling Storage in your Supabase dashboard
-- ============================================================

insert into storage.buckets (id, name, public)
values
  ('goose-assets', 'goose-assets', true),
  ('avatars',     'avatars',     true),
  ('review-images', 'review-images', true)
on conflict (id) do nothing;

-- Storage RLS: users can upload to their own folder
create policy "avatars: own upload"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "avatars: public read"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "review-images: own upload"
  on storage.objects for insert
  with check (
    bucket_id = 'review-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "review-images: public read"
  on storage.objects for select
  using (bucket_id = 'review-images');

create policy "goose-assets: service role upload"
  on storage.objects for insert
  with check (bucket_id = 'goose-assets');   -- edge function uses service key

create policy "goose-assets: public read"
  on storage.objects for select
  using (bucket_id = 'goose-assets');


-- ============================================================
-- DONE
-- Next steps:
--   1. Enable PostGIS in Dashboard > Database > Extensions
--   2. Enable pg_cron in Dashboard > Database > Extensions
--   3. Deploy edge functions: egg-unlock, goose-gen, review-submit,
--      leaderboard-refresh, friend-search, business-admin
--   4. Set env vars: OPENAI_API_KEY (or FAL_KEY), GOOGLE_MAPS_KEY
-- ============================================================
