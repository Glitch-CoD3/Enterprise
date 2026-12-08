alter table public.portfolio_feed_posts
  add column if not exists media_urls text[] not null default '{}',
  add column if not exists media_paths text[] not null default '{}';

update public.portfolio_feed_posts
set media_urls = array[media_url],
    media_paths = case when media_path is null then '{}'::text[] else array[media_path] end
where media_type = 'image'
  and cardinality(media_urls) = 0
  and media_url <> '';

alter table public.portfolio_feed_posts
  drop constraint if exists portfolio_feed_posts_max_four_images;

alter table public.portfolio_feed_posts
  add constraint portfolio_feed_posts_max_four_images
  check (cardinality(media_urls) <= 4);
