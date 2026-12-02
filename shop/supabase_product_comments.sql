begin;

create table if not exists public.product_comments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists product_comments_product_created_idx
  on public.product_comments (product_id, created_at desc);

create table if not exists public.product_comment_replies (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.product_comments(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists product_comment_replies_comment_created_idx
  on public.product_comment_replies (comment_id, created_at);

alter table public.product_comments enable row level security;
alter table public.product_comment_replies enable row level security;

revoke all on table public.product_comments from public, anon, authenticated;
revoke all on table public.product_comment_replies from public, anon, authenticated;

grant select, insert on table public.product_comments to anon, authenticated;
grant select on table public.product_comment_replies to anon, authenticated;

drop policy if exists product_comments_public_read on public.product_comments;
create policy product_comments_public_read
  on public.product_comments
  for select
  to anon, authenticated
  using (true);

drop policy if exists product_comments_public_insert on public.product_comments;
create policy product_comments_public_insert
  on public.product_comments
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(author_name)) between 1 and 80
    and char_length(btrim(body)) between 1 and 2000
    and exists (
      select 1
      from public.products as p
      where p.id = product_id
        and p.status = 'active'
        and p.deleted_at is null
    )
  );

drop policy if exists product_comment_replies_public_read on public.product_comment_replies;
create policy product_comment_replies_public_read
  on public.product_comment_replies
  for select
  to anon, authenticated
  using (true);

create or replace function public.reply_to_product_comment(
  p_comment_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_user_id uuid := auth.uid();
  clean_body text := pg_catalog.btrim(coalesce(p_body, ''));
  new_reply_id uuid;
begin
  if current_user_id is null or not exists (
    select 1
    from public.users as u
    join public.user_roles as r on r.id = u.role_id
    where u.id = current_user_id
      and r.role_name = 'admin'
  ) then
    raise exception using
      errcode = '42501',
      message = 'Only admins can reply to product comments.';
  end if;

  if clean_body = '' or pg_catalog.char_length(clean_body) > 2000 then
    raise exception using
      errcode = '22023',
      message = 'A reply must contain 1 to 2000 characters.';
  end if;

  insert into public.product_comment_replies (comment_id, body)
  values (p_comment_id, clean_body)
  returning id into new_reply_id;

  return new_reply_id;
end;
$function$;

revoke all on function public.reply_to_product_comment(uuid, text) from public, anon, authenticated;
grant execute on function public.reply_to_product_comment(uuid, text) to authenticated;

commit;
