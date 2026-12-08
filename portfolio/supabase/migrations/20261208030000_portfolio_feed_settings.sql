create table if not exists public.portfolio_feed_settings (
  id smallint primary key default 1 check (id = 1),
  brand_subtitle text not null default 'Learning journal',
  browse_label text not null default 'Browse posts',
  intro_eyebrow text not null default 'Notes, builds & little discoveries',
  intro_title text not null default 'A life in',
  intro_title_accent text not null default 'progress.',
  intro_body text not null default 'Things I’m learning, making, and noticing along the way.',
  sidebar_bio text not null default 'A collection of what I’m learning and creating every day.',
  sidebar_note text not null default 'Small steps add up. This is where I keep track of mine.',
  post_footer text not null default 'Shared from the learning journal',
  updated_at timestamptz not null default now()
);

insert into public.portfolio_feed_settings (id)
values (1)
on conflict (id) do nothing;

drop trigger if exists portfolio_feed_settings_updated_at on public.portfolio_feed_settings;
create trigger portfolio_feed_settings_updated_at
before update on public.portfolio_feed_settings
for each row execute function public.set_portfolio_updated_at();

alter table public.portfolio_feed_settings enable row level security;

drop policy if exists "Public can read feed settings" on public.portfolio_feed_settings;
create policy "Public can read feed settings"
on public.portfolio_feed_settings for select to anon, authenticated
using (true);

drop policy if exists "Admins can manage feed settings" on public.portfolio_feed_settings;
create policy "Admins can manage feed settings"
on public.portfolio_feed_settings for all to authenticated
using ((select public.is_portfolio_admin()))
with check ((select public.is_portfolio_admin()));

grant select on public.portfolio_feed_settings to anon, authenticated;
grant insert, update, delete on public.portfolio_feed_settings to authenticated;
