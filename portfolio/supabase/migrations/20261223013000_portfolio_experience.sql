alter table public.portfolio_site_settings
  add column if not exists experience_heading text not null default 'Experience';

create table if not exists public.portfolio_experience (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  highlights text not null default '',
  sort_order integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists portfolio_experience_updated_at on public.portfolio_experience;
create trigger portfolio_experience_updated_at before update on public.portfolio_experience
for each row execute function public.set_portfolio_updated_at();

alter table public.portfolio_experience enable row level security;

drop policy if exists "Public can read visible experience" on public.portfolio_experience;
create policy "Public can read visible experience"
on public.portfolio_experience for select to anon, authenticated using (visible);
drop policy if exists "Admins can read all experience" on public.portfolio_experience;
create policy "Admins can read all experience"
on public.portfolio_experience for select to authenticated
using ((select public.is_portfolio_admin()));
drop policy if exists "Admins can manage experience" on public.portfolio_experience;
create policy "Admins can manage experience"
on public.portfolio_experience for all to authenticated
using ((select public.is_portfolio_admin()))
with check ((select public.is_portfolio_admin()));

grant select on public.portfolio_experience to anon, authenticated;
grant insert, update, delete on public.portfolio_experience to authenticated;

insert into public.portfolio_experience (title, highlights, sort_order)
select seed.title, seed.highlights, seed.sort_order
from (values
  (
    'DevOps & Cloud Engineering',
    E'Designed and implemented CI/CD pipelines for automated application building and deployment.\nDeployed and managed containerized applications in cloud environments.\nUsed Docker for application containerization and environment consistency.\nConfigured NGINX as a reverse proxy and load balancer.\nExplored scalable deployment strategies and application performance testing.',
    1
  ),
  (
    'Backend Engineering & System Design',
    E'Developed and tested RESTful APIs using modern backend technologies.\nUsed Postman for API testing, debugging, and request validation.\nImplemented Redis caching concepts to improve application response times and reduce repeated database queries.\nExplored scalable system architecture, performance optimization, and efficient request handling.',
    2
  ),
  (
    'AI & LLM Engineering',
    E'Developed AI-powered applications using Large Language Models (LLMs).\nBuilt Retrieval-Augmented Generation (RAG) workflows for document-based question answering.\nExploring production-grade AI system architecture, retrieval optimization, and scalable LLM application development.',
    3
  )
) as seed(title, highlights, sort_order)
where not exists (select 1 from public.portfolio_experience);

notify pgrst, 'reload schema';
