-- Video po proizvodu (boji). Poster = isti naziv + "-poster.webp".
alter table public.products add column if not exists video text;
update storage.buckets set file_size_limit = 52428800,
  allowed_mime_types = array['image/webp','image/jpeg','image/png','image/avif','video/mp4','video/webm','video/quicktime']
  where id = 'products';
