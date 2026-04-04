insert into storage.buckets (id, name, public)
values ('review-images', 'review-images', true)
on conflict (id) do nothing;

create policy "review-images: own upload"
  on storage.objects for insert
  with check (
    bucket_id = 'review-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "review-images: public read"
  on storage.objects for select
  using (bucket_id = 'review-images');