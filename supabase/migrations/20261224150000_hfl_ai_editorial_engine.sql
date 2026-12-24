-- HFL AI Editorial Engine: additive-only schema. No existing platform tables are modified.
create table if not exists public.editorial_articles (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (brand in ('hfl_tech','hfl_foundation')),
  title text not null, slug text not null, excerpt text not null default '',
  content_markdown text not null default '', seo_title text not null default '',
  meta_description text not null default '', focus_keyword text not null default '',
  status text not null default 'draft' check (status in ('draft','needs_review','approved','published','rejected','archived')),
  source_count integer not null default 0 check (source_count >= 0),
  fact_check jsonb not null default '{}'::jsonb, metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null, approved_at timestamptz,
  published_at timestamptz, canonical_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (brand, slug)
);
create table if not exists public.editorial_sources (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.editorial_articles(id) on delete cascade,
  url text not null, title text not null default '', publisher text not null default '',
  source_type text not null default 'reference' check (source_type in ('primary','official','news','research','reference')),
  accessed_at timestamptz not null default now(), notes text not null default '',
  created_at timestamptz not null default now(), unique (article_id,url)
);
create table if not exists public.editorial_runs (
  id uuid primary key default gen_random_uuid(), workflow text not null,
  brand text check (brand in ('hfl_tech','hfl_foundation')),
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','skipped','needs_review')),
  input jsonb not null default '{}'::jsonb, output jsonb not null default '{}'::jsonb,
  error text, started_at timestamptz, finished_at timestamptz,
  created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.editorial_jobs (
  id uuid primary key default gen_random_uuid(), workflow text not null,
  brand text check (brand in ('hfl_tech','hfl_foundation')),
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','paused')),
  scheduled_for timestamptz not null default now(), attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts between 1 and 10),
  payload jsonb not null default '{}'::jsonb, last_error text, locked_at timestamptz,
  completed_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists editorial_articles_brand_status_created_idx on public.editorial_articles(brand,status,created_at desc);
create index if not exists editorial_sources_article_idx on public.editorial_sources(article_id);
create index if not exists editorial_runs_created_idx on public.editorial_runs(created_at desc);
create index if not exists editorial_jobs_due_idx on public.editorial_jobs(status,scheduled_for);
alter table public.editorial_articles enable row level security;
alter table public.editorial_sources enable row level security;
alter table public.editorial_runs enable row level security;
alter table public.editorial_jobs enable row level security;
revoke all on public.editorial_articles,public.editorial_sources,public.editorial_runs,public.editorial_jobs from anon,authenticated;
grant select,insert,update,delete on public.editorial_articles,public.editorial_sources,public.editorial_runs,public.editorial_jobs to authenticated;
grant select on public.editorial_articles,public.editorial_sources to anon;
grant all on public.editorial_articles,public.editorial_sources,public.editorial_runs,public.editorial_jobs to service_role;
drop policy if exists editorial_articles_staff_access on public.editorial_articles;
create policy editorial_articles_staff_access on public.editorial_articles for all to authenticated
using(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')))
with check(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')));
drop policy if exists editorial_sources_staff_access on public.editorial_sources;
create policy editorial_sources_staff_access on public.editorial_sources for all to authenticated
using(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')))
with check(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')));
drop policy if exists editorial_runs_staff_access on public.editorial_runs;
create policy editorial_runs_staff_access on public.editorial_runs for all to authenticated
using(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')))
with check(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')));
drop policy if exists editorial_jobs_staff_access on public.editorial_jobs;
create policy editorial_jobs_staff_access on public.editorial_jobs for all to authenticated
using(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')))
with check(exists(select 1 from public.staff_memberships sm where sm.user_id=(select auth.uid()) and sm.is_active and sm.role in('owner','admin')));
drop policy if exists editorial_published_public_read on public.editorial_articles;
create policy editorial_published_public_read on public.editorial_articles for select to anon,authenticated using(status='published');
drop policy if exists editorial_published_sources_public_read on public.editorial_sources;
create policy editorial_published_sources_public_read on public.editorial_sources for select to anon,authenticated
using(exists(select 1 from public.editorial_articles a where a.id=article_id and a.status='published'));
