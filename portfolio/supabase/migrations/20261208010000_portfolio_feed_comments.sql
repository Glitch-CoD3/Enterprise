create table if not exists public.portfolio_feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.portfolio_feed_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists portfolio_feed_comments_post_created_at_idx
  on public.portfolio_feed_comments (post_id, created_at);

alter table public.portfolio_feed_comments enable row level security;

drop policy if exists "Public can read comments on visible feed posts" on public.portfolio_feed_comments;
create policy "Public can read comments on visible feed posts"
on public.portfolio_feed_comments for select to anon, authenticated
using (
  exists (
    select 1
    from public.portfolio_feed_posts
    where id = post_id and visible
  )
);

drop policy if exists "Authors and admins can delete feed comments" on public.portfolio_feed_comments;
create policy "Authors and admins can delete feed comments"
on public.portfolio_feed_comments for delete to authenticated
using (user_id = (select auth.uid()) or (select public.is_portfolio_admin()));

grant select on public.portfolio_feed_comments to anon, authenticated;
grant delete on public.portfolio_feed_comments to authenticated;

create or replace function public.create_portfolio_feed_comment(
  p_post_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  comment_id uuid;
  comment_author text;
begin
  if auth.uid() is null then
    raise exception 'Sign in to comment.' using errcode = '42501';
  end if;
  if p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then
    raise exception 'Comments must be between 1 and 2000 characters.' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.portfolio_feed_posts
    where id = p_post_id and visible
  ) then
    raise exception 'This post is not available for comments.' using errcode = '22023';
  end if;

  comment_author := coalesce(
    nullif(btrim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    nullif(split_part(auth.jwt() ->> 'email', '@', 1), ''),
    'Member'
  );

  insert into public.portfolio_feed_comments (post_id, user_id, author_name, body)
  values (p_post_id, auth.uid(), comment_author, btrim(p_body))
  returning id into comment_id;

  return comment_id;
end;
$$;

revoke all on function public.create_portfolio_feed_comment(uuid, text) from public;
grant execute on function public.create_portfolio_feed_comment(uuid, text) to authenticated;
