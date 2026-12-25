create or replace view public.published_editorial_articles with (security_barrier = true) as
select id, title, slug, excerpt, content_markdown, seo_title, meta_description, focus_keyword, published_at, canonical_url, metadata, brand, status
from public.editorial_articles
where status = 'published';

create or replace view public.published_editorial_sources with (security_barrier = true) as
select s.article_id, s.url, s.title, s.publisher, s.source_type
from public.editorial_sources s
inner join public.editorial_articles a on a.id = s.article_id
where a.status = 'published';

grant select on public.published_editorial_articles to anon, authenticated;
grant select on public.published_editorial_sources to anon, authenticated;
