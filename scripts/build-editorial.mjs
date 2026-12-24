import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const supabaseUrl = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY || "";
const brand = process.env.EDITORIAL_BRAND || "hfl_tech";
const config = {
  hfl_tech: { host: "https://hfltech.in", folder: "insights", name: "HFL Tech", label: "HFL Tech Insights" },
  hfl_foundation: { host: "https://hflfoundation.in", folder: "news", name: "HFL Foundation", label: "HFL Foundation News" }
}[brand];
if (!config) throw new Error("EDITORIAL_BRAND must be hfl_tech or hfl_foundation");
if (!supabaseUrl || !publicKey) throw new Error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Render build environment.");

const headers = { apikey: publicKey, Authorization: "Bearer " + publicKey };
const articlesUrl = new URL("/rest/v1/editorial_articles", supabaseUrl);
Object.entries({select:"id,title,slug,excerpt,content_markdown,seo_title,meta_description,focus_keyword,published_at,canonical_url,metadata",brand:"eq."+brand,status:"eq.published",order:"published_at.desc"}).forEach(([k,v]) => articlesUrl.searchParams.set(k,v));
const response = await fetch(articlesUrl, { headers });
if (!response.ok) throw new Error("Editorial content fetch failed: " + response.status);
const articles = await response.json();
const sourceMap = new Map();
if (articles.length) {
  const sourceUrl = new URL("/rest/v1/editorial_sources", supabaseUrl);
  sourceUrl.searchParams.set("select","article_id,url,title,publisher,source_type");
  sourceUrl.searchParams.set("article_id","in.(" + articles.map(a => a.id).join(",") + ")");
  const sourceResponse = await fetch(sourceUrl,{headers});
  if (!sourceResponse.ok) throw new Error("Editorial source references fetch failed: " + sourceResponse.status);
  for (const source of await sourceResponse.json()) {
    if (!sourceMap.has(source.article_id)) sourceMap.set(source.article_id,[]);
    sourceMap.get(source.article_id).push(source);
  }
}

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const inline = value => esc(value)
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/\*([^*]+)\*/g, "<em>$1</em>")
  .replace(/`([^`]+)`/g, "<code>$1</code>");

function markdownToHtml(value) {
  const blocks = String(value || "").trim().split(/\n\s*\n/);
  const html = [];
  let list = [];
  function closeList() {
    if (list.length) {
      html.push("<ul>" + list.map(x => "<li>" + inline(x) + "</li>").join("") + "</ul>");
      list = [];
    }
  }
  for (const block of blocks) {
    const lines = block.split("\n");
    if (lines.every(line => /^[-*]\s+/.test(line))) {
      list.push(...lines.map(line => line.replace(/^[-*]\s+/, "")));
      continue;
    }
    closeList();
    const heading = block.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      html.push("<h" + level + ">" + inline(heading[2]) + "</h" + level + ">");
    } else {
      html.push("<p>" + lines.map(inline).join("<br>") + "</p>");
    }
  }
  closeList();
  return html.join("\n");
}

const baseHtml = await readFile(path.join(root, "index.html"), "utf8");
const headMatch = baseHtml.match(/<head>([\s\S]*?)<\/head>/i);
const headerMatch = baseHtml.match(/<header\b[\s\S]*?<\/header>/i);
const footerMatch = baseHtml.match(/<footer\b[\s\S]*?<\/footer>/i);
if (!headMatch || !headerMatch || !footerMatch) throw new Error("Existing site head, header or footer not found; refusing to generate a different site shell.");
const cleanHead = headMatch[1]
  .replace(/<title>[\s\S]*?<\/title>/i, "")
  .replace(/<meta\s+name=["']description["'][^>]*>/i, "")
  .replace(/<link\s+rel=["']canonical["'][^>]*>/i, "")
  .replace(/<meta\s+name=["']keywords["'][^>]*>/i, "")
  .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>/gi, "")
  .replace(/<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi, "")
  .replace(/<script\s+type=["']application\/ld\+json["'][\s\S]*?<\/script>/gi, "");

function headFor(article, canonicalOverride) {
  const url = canonicalOverride || article.canonical_url || config.host + "/" + config.folder + "/" + article.slug + ".html";
  const title = article.seo_title || article.title;
  const description = article.meta_description || article.excerpt;
  const tags = Array.isArray(article.metadata?.tags) ? article.metadata.tags : [];
  const related = Array.isArray(article.metadata?.related_queries) ? article.metadata.related_queries : [];
  const keywords = [...new Set([article.focus_keyword, ...tags].filter(Boolean))].slice(0, 8);
  const schemaKeywords = [...new Set([article.focus_keyword, ...tags, ...related].filter(Boolean))].slice(0, 12);
  const section = article.metadata?.category || config.label;
  const published = article.published_at || undefined;
  const modified = article.metadata?.last_reviewed_at || article.published_at || undefined;
  const image = typeof article.metadata?.og_image_url === "string" && article.metadata.og_image_url.startsWith("https://") ? article.metadata.og_image_url : "";
  const articleSchema = {
    "@type":"Article", "headline":article.title, "description":description,
    "mainEntityOfPage":{"@type":"WebPage","@id":url},
    "datePublished":published, "dateModified":modified,
    "inLanguage":"en-IN", "isAccessibleForFree":true, "articleSection":section,
    "keywords":schemaKeywords, "wordCount":String(article.content_markdown || "").trim().split(/\\s+/).filter(Boolean).length,
    "author":{"@type":"Organization","name":config.name,"url":config.host},
    "publisher":{"@type":"Organization","name":config.name,"url":config.host}
  };
  const graph = {
    "@context":"https://schema.org",
    "@graph":[
      articleSchema,
      {"@type":"WebPage","@id":url,"url":url,"name":title,"description":description,"inLanguage":"en-IN","isPartOf":{"@type":"WebSite","name":config.name,"url":config.host}},
      {"@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":1,"name":config.name,"item":config.host + "/"},
        {"@type":"ListItem","position":2,"name":config.label,"item":config.host + "/" + config.folder + "/"},
        {"@type":"ListItem","position":3,"name":article.title,"item":url}
      ]}
    ]
  };
  const socialImage = image ? "<meta property=\\"og:image\\" content=\\"" + esc(image) + "\\"><meta name=\\"twitter:image\\" content=\\"" + esc(image) + "\\">" : "";
  const card = image ? "summary_large_image" : "summary";
  return "<head>" + cleanHead +
    "<title>" + esc(title) + "</title><meta name=\\"description\\" content=\\"" + esc(description) + "\\">" +
    (keywords.length ? "<meta name=\\"keywords\\" content=\\"" + esc(keywords.join(", ")) + "\\">" : "") +
    "<meta name=\\"author\\" content=\\"" + esc(config.name) + "\\"><meta name=\\"robots\\" content=\\"index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1\\">" +
    "<link rel=\\"canonical\\" href=\\"" + esc(url) + "\\"><meta property=\\"og:locale\\" content=\\"en_IN\\">" +
    "<meta property=\\"og:type\\" content=\\"article\\"><meta property=\\"og:site_name\\" content=\\"" + esc(config.name) + "\\"><meta property=\\"og:title\\" content=\\"" + esc(title) + "\\"><meta property=\\"og:description\\" content=\\"" + esc(description) + "\\"><meta property=\\"og:url\\" content=\\"" + esc(url) + "\\"><meta property=\\"article:section\\" content=\\"" + esc(section) + "\\">" +
    (published ? "<meta property=\\"article:published_time\\" content=\\"" + esc(published) + "\\">" : "") +
    (modified ? "<meta property=\\"article:modified_time\\" content=\\"" + esc(modified) + "\\">" : "") +
    socialImage + "<meta name=\\"twitter:card\\" content=\\"" + card + "\\"><meta name=\\"twitter:title\\" content=\\"" + esc(title) + "\\"><meta name=\\"twitter:description\\" content=\\"" + esc(description) + "\\">" +
    "<script type=\\"application/ld+json\\">" + JSON.stringify(graph) + "</script></head>";
}

const articleCss = ".editorial-wrap{width:min(820px,calc(100% - 40px));margin:0 auto;padding:64px 0 100px}.editorial-back{display:inline-block;color:var(--muted,#888);font-size:14px;text-decoration:none;margin:8px 0 26px}.editorial-eyebrow{font:12px/1.5 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#888);margin:24px 0 12px}.editorial-wrap h1{font-size:clamp(34px,6vw,58px);line-height:1.08;letter-spacing:-.045em;margin:0 0 22px}.editorial-excerpt{font-size:clamp(18px,2.5vw,22px);line-height:1.55;color:var(--muted,#888);max-width:720px}.editorial-byline{font-size:13px;color:var(--muted,#888);margin:24px 0 38px}.editorial-content{font-size:17px;line-height:1.8;max-width:760px}.editorial-content h2{font-size:27px;line-height:1.25;margin:42px 0 12px;letter-spacing:-.025em}.editorial-content h3{font-size:21px;margin:30px 0 10px}.editorial-content p{margin:0 0 20px}.editorial-content ul{padding-left:24px;margin:0 0 24px}.editorial-content li{padding-left:4px;margin:8px 0}.editorial-content a{color:inherit;text-decoration:underline;text-underline-offset:3px}.editorial-content code{font-family:ui-monospace,monospace;font-size:.9em}.editorial-references{margin-top:48px;padding-top:24px;border-top:1px solid var(--line,rgba(128,128,128,.25));font-size:14px}.editorial-references h2{font-size:20px}.editorial-references ul{padding-left:20px}.editorial-references li{margin:8px 0;color:var(--muted,#888)}.editorial-canonical{margin-top:48px;padding-top:22px;border-top:1px solid var(--line,rgba(128,128,128,.25));font-size:13px;color:var(--muted,#888)}@media(max-width:600px){.editorial-wrap{padding-top:38px}}";
const indexCss = ".editorial-wrap{width:min(1000px,calc(100% - 40px));margin:0 auto;padding:64px 0 100px}.editorial-eyebrow{font:12px/1.5 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#888)}.editorial-wrap h1{font-size:clamp(36px,6vw,58px);line-height:1.1}.editorial-card{padding:26px 0;border-top:1px solid var(--line,rgba(128,128,128,.25))}.editorial-card h2{font-size:clamp(22px,3vw,30px);margin:8px 0}.editorial-card a{color:inherit;text-decoration:none}.editorial-card a:hover{text-decoration:underline}.editorial-card p{max-width:760px;color:var(--muted,#888);line-height:1.7}";

function articlePage(article) {
  const date = article.published_at ? new Date(article.published_at).toLocaleDateString("en-IN",{year:"numeric",month:"long",day:"numeric"}) : "";
  const refs = (sourceMap.get(article.id) || []).map(source =>
    '<li><a href="' + esc(source.url) + '" rel="noopener noreferrer">' + esc(source.title || source.publisher || source.url) + '</a>' +
    (source.publisher ? '<span> — ' + esc(source.publisher) + '</span>' : '') + '</li>'
  ).join("");
  const referenceSection = refs ? '<section class="editorial-references"><h2>Sources and further reading</h2><ul>' + refs + '</ul></section>' : "";
  const main = '<main id="main" class="editorial-main"><section class="editorial-wrap">' +
    '<a class="editorial-back" href="/' + config.folder + '/">← ' + config.label + '</a>' +
    '<p class="editorial-eyebrow">' + config.label + '</p><h1>' + esc(article.title) + '</h1>' +
    '<p class="editorial-excerpt">' + esc(article.excerpt) + '</p><p class="editorial-byline">' +
    config.name + ' Editorial Desk' + (date ? " · " + esc(date) : "") + '</p>' +
    '<article class="editorial-content">' + markdownToHtml(article.content_markdown) + '</article>' +
    referenceSection + '<p class="editorial-canonical">Published by <a href="' + config.host + '/">' + config.name + '</a>.</p>' +
    '<a class="editorial-back" href="/' + config.folder + '/">← Back to all articles</a></section></main>';
  return '<!doctype html><html lang="en-IN">' + headFor(article) + '<body>' + headerMatch[0] + main +
    footerMatch[0] + '<style>' + articleCss + '</style></body></html>';
}

function indexPage() {
  const cards = articles.map(a => '<article class="editorial-card"><p class="editorial-eyebrow">' +
    esc(a.metadata?.category || config.label) + '</p><h2><a href="./' + esc(a.slug) + '.html">' +
    esc(a.title) + '</a></h2><p>' + esc(a.excerpt) + '</p></article>').join("");
  const fake = {title:config.label,seo_title:config.label,meta_description:"Articles and practical guides from " + config.name + ".",excerpt:"",slug:"",published_at:null,metadata:{}};
  const canonical = config.host + "/" + config.folder + "/";
  const main = '<main id="main"><section class="editorial-wrap"><p class="editorial-eyebrow">' + config.label +
    '</p><h1>' + config.label + '</h1><p class="editorial-excerpt">Practical guides, research notes and updates from ' +
    config.name + '.</p><div class="editorial-list">' + cards + '</div></section></main>';
  return '<!doctype html><html lang="en-IN">' + headFor(fake,canonical) + '<body>' + headerMatch[0] +
    main + footerMatch[0] + '<style>' + indexCss + '</style></body></html>';
}

const outDir = path.join(root, config.folder);
await mkdir(outDir, { recursive: true });
for (const article of articles) await writeFile(path.join(outDir, article.slug + ".html"), articlePage(article), "utf8");
await writeFile(path.join(outDir,"index.html"),indexPage(),"utf8");

const sitemapPath = path.join(root,"sitemap.xml");
let sitemap = await readFile(sitemapPath,"utf8");
for (const article of articles) {
  const url = config.host + "/" + config.folder + "/" + article.slug + ".html";
  if (!sitemap.includes(url)) sitemap = sitemap.replace("</urlset>","<url><loc>" + esc(url) + "</loc><lastmod>" +
    new Date(article.published_at || Date.now()).toISOString().slice(0,10) + "</lastmod></url></urlset>");
}
await writeFile(sitemapPath,sitemap,"utf8");
console.log("Editorial static build complete:",brand,articles.length,"published articles using existing site header, footer and stylesheet.");
