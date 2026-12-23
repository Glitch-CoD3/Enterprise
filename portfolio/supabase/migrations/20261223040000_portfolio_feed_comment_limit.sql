alter table public.portfolio_feed_comments
  drop constraint if exists portfolio_feed_comments_body_check;

alter table public.portfolio_feed_comments
  add constraint portfolio_feed_comments_body_check
  check (char_length(btrim(body)) between 1 and 400);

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
  if p_body is null or char_length(btrim(p_body)) not between 1 and 400 then
    raise exception 'Comments must be between 1 and 400 characters.' using errcode = '22023';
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
  if p_body is null or char_length(btrim(p_body)) not between 1 and 400 then
    raise exception 'Replies must be between 1 and 400 characters.' using errcode = '22023';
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

revoke all on function public.create_portfolio_feed_comment(uuid, text) from public;
grant execute on function public.create_portfolio_feed_comment(uuid, text) to authenticated;
revoke all on function public.reply_to_portfolio_feed_comment(uuid, text) from public;
grant execute on function public.reply_to_portfolio_feed_comment(uuid, text) to authenticated;
