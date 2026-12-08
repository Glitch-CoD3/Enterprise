alter table public.portfolio_feed_comments
  add column if not exists parent_comment_id uuid references public.portfolio_feed_comments (id) on delete cascade,
  add column if not exists is_admin_reply boolean not null default false;

create index if not exists portfolio_feed_comments_parent_created_at_idx
  on public.portfolio_feed_comments (parent_comment_id, created_at)
  where parent_comment_id is not null;

create or replace function public.reply_to_portfolio_feed_comment(
  p_comment_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reply_post_id uuid;
  reply_id uuid;
  reply_author text;
  reply_is_admin boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in to reply.' using errcode = '42501';
  end if;
  if p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then
    raise exception 'Replies must be between 1 and 2000 characters.' using errcode = '22023';
  end if;

  select post_id
  into reply_post_id
  from public.portfolio_feed_comments
  where id = p_comment_id;

  if not found or not exists (
    select 1
    from public.portfolio_feed_posts
    where id = reply_post_id and visible
  ) then
    raise exception 'This comment is not available for a reply.' using errcode = '22023';
  end if;

  reply_author := coalesce(
    nullif(btrim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    nullif(split_part(auth.jwt() ->> 'email', '@', 1), ''),
    'Member'
  );
  reply_is_admin := public.is_portfolio_admin();

  insert into public.portfolio_feed_comments (
    post_id,
    user_id,
    author_name,
    body,
    parent_comment_id,
    is_admin_reply
  )
  values (
    reply_post_id,
    auth.uid(),
    reply_author,
    btrim(p_body),
    p_comment_id,
    reply_is_admin
  )
  returning id into reply_id;

  return reply_id;
end;
$$;

revoke all on function public.reply_to_portfolio_feed_comment(uuid, text) from public;
grant execute on function public.reply_to_portfolio_feed_comment(uuid, text) to authenticated;
