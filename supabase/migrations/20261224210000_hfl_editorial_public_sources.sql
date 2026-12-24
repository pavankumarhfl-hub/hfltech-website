grant select (article_id,url,title,publisher,source_type) on public.editorial_sources to anon;
drop policy if exists editorial_published_sources_public_read on public.editorial_sources;
create policy editorial_published_sources_public_read on public.editorial_sources for select to anon, authenticated
using (exists (select 1 from public.editorial_articles a where a.id=article_id and a.status='published'));