alter table public.portfolio_site_settings
  add column if not exists hero_welcome_kicker text not null default 'Welcome to my',
  add column if not exists hero_welcome_title text not null default 'Portfolio',
  add column if not exists hero_year text not null default '',
  add column if not exists hero_role text not null default 'Forward Deployed Engineer',
  add column if not exists hero_summary text not null default 'I work inside product and platform teams, then design, deploy, and operate the systems that have to hold up in production.',
  add column if not exists hero_tags text not null default 'Systems, Cloud delivery, Applied AI, Production operations',
  add column if not exists hero_meta text not null default '',
  add column if not exists hero_cta_label text not null default 'Explore selected work';
