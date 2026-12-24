import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const supabaseUrl = process.env.SUPABASE_URL || "https://bgzcckqlhsrdqexktsvi.supabase.co";
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_xWsmzvWFJd7sVjNJBmTmtg_Dxn0XY6H";
const brand = process.env.EDITORIAL_BRAND || "hfl_tech";
const config = {
  hfl_tech: { host: "https://hfltech.in", folder: "insights", label: "HFL Tech Insights", name: "HFL Tech" },
  hfl_foundation: { host: "https://hflfoundation.in", folder: "news", label: "HFL Foundation News", name: "HFL Foundation" }
}[brand];
if (!config) throw new Error("EDITORIAL_BRAND must be hfl_tech or hfl_foundation");
const endpoint = new URL("/rest/v1/editorial_articles", supabaseUrl);
endpoint.searchParams.set("select", "id,title,slug,excerpt,content_markdown,seo_title,meta_description,focus_keyword,published_at,canonical_url");
endpoint.searchParams.set("brand", "eq." + brand);
endpoint.searchParams.set("status", "eq.published");
endpoint.searchParams.set("order", "published_at.desc");
const response = await fetch(endpoint, { headers: { apikey: publicKey, Authorization: "Bearer " + publicKey } });
if (!response.ok) throw new Error("Editorial content fetch failed: " + response.status);
const articles = await response.json();
const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const markdownToHtml = value => escape(value).split(/\n{2,}/).map(block => {
  const heading = block.match(/^(#{1,3})\s+(.+)$/);
  if (heading) { const level=heading[1].length; return "<h"+level+">"+escape(heading[2])+"</h"+level+">"; }
  if (/^[-*]\s/m.test(block)) return "<ul>"+block.split("\n").filter(x=>/^[-*]\s/.test(x)).map(x=>"<li>"+x.replace(/^[-*]\s/,"")+"</li>").join("")+"</ul>";
  return "<p>"+block.replace(/\n/g,"<br>")+"</p>";
}).join("\n");
const shell = (article, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow"><title>${escape(article.seo_title || article.title)}</title><meta name="description" content="${escape(article.meta_description || article.excerpt)}"><link rel="canonical" href="${escape(article.canonical_url || config.host+"/"+config.folder+"/"+article.slug)}"><meta property="og:type" content="article"><meta property="og:title" content="${escape(article.title)}"><meta property="og:description" content="${escape(article.excerpt)}"><style>body{margin:0;font:17px/1.75 system-ui,-apple-system,Segoe UI,sans-serif;color:#171717;background:#fff}.wrap{max-width:780px;margin:0 auto;padding:42px 22px 80px}a{color:inherit}.brand{font-size:13px;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;font-weight:700}.eyebrow{margin-top:64px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#777}h1{font-size:clamp(34px,6vw,54px);line-height:1.12;letter-spacing:-.04em;margin:14px 0 18px}h2{margin-top:38px;font-size:27px;line-height:1.25}p{color:#444}.excerpt{font-size:20px;color:#555}.article{margin-top:36px}.back{display:inline-block;margin-top:44px;color:#666;font-size:14px}</style></head><body><main class="wrap"><a class="brand" href="/">${config.name}</a><div class="eyebrow">${config.label}</div><h1>${escape(article.title)}</h1><p class="excerpt">${escape(article.excerpt)}</p><article class="article">${body}</article><a class="back" href="/${config.folder}/">← All ${config.label}</a></main></body></html>`;
const outDir = path.join(root, config.folder);
await mkdir(outDir, { recursive: true });
const urls=[];
for (const article of articles) {
  const html = shell(article, markdownToHtml(article.content_markdown || ""));
  await writeFile(path.join(outDir, article.slug + ".html"), html, "utf8");
  urls.push(config.host + "/" + config.folder + "/" + article.slug + ".html");
}
const index = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${config.label} | ${config.name}</title><meta name="description" content="Updates and articles from ${config.name}."></head><body style="font:16px/1.6 system-ui;max-width:850px;margin:50px auto;padding:0 20px"><a href="/">${config.name}</a><h1>${config.label}</h1><ul>${articles.map(a=>'<li><a href="./'+escape(a.slug)+'.html">'+escape(a.title)+'</a><p>'+escape(a.excerpt)+'</p></li>').join("")}</ul></body></html>`;
await writeFile(path.join(outDir, "index.html"), index, "utf8");
const sitemapPath=path.join(root,"sitemap.xml");
try {
  let sitemap=await readFile(sitemapPath,"utf8");
  for (const url of urls) if (!sitemap.includes(url)) sitemap=sitemap.replace("</urlset>", "<url><loc>"+escape(url)+"</loc></url></urlset>");
  await writeFile(sitemapPath,sitemap,"utf8");
} catch {}
console.log("Editorial static build complete:", brand, articles.length, "published articles.");
