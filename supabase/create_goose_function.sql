-- ============================================================
-- RPC FUNCTION: create_goose_from_review
-- Creates a goose record after a review is submitted
-- ============================================================

create or replace function public.create_goose_from_review(
  p_user_id uuid,
  p_egg_id uuid,
  p_asset_url text
)
returns uuid   -- returns the goose_id
language plpgsql
security definer
as $$
declare
  v_unlock_id uuid;
  v_goose_id  uuid;
begin
  -- Get the unlock record
  select id into v_unlock_id
  from public.egg_unlocks
  where user_id = p_user_id and egg_id = p_egg_id;

  if v_unlock_id is null then
    raise exception 'No unlock found for this egg and user';
  end if;

  -- Create goose (this will trigger auto_add_to_gallery)
  insert into public.geese (user_id, egg_id, unlock_id, asset_url)
  values (p_user_id, p_egg_id, v_unlock_id, p_asset_url)
  on conflict (user_id, egg_id) do nothing
  returning id into v_goose_id;

  if v_goose_id is null then
    -- Goose already exists
    select id into v_goose_id
    from public.geese
    where user_id = p_user_id and egg_id = p_egg_id;
  end if;

  return v_goose_id;
end;
$$;

-- Add insert policy for geese if not already present
create policy "geese: user inserts own"
  on public.geese for insert
  with check (auth.uid() = user_id);
