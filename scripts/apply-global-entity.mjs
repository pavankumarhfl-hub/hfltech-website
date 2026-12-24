import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = new URL("../", import.meta.url).pathname;
const founderUrl = "https://in.linkedin.com/in/pavan-kumar-bn-7321a341a";
const githubUrl = "https://github.com/pavankumarhfl-hub";
const ogImage = "https://hfltech.in/assets/hfl-tech-og.svg";

const organization = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://hfltech.in/#organization",
      "name": "HFL Tech",
      "legalName": "HFL Tech",
      "alternateName": ["HFL Technologies", "HFL Tech India"],
      "url": "https://hfltech.in/",
      "disambiguatingDescription": "Software engineering and AI workflow automation company based in Mysuru, Karnataka, India. HFL Tech develops AgentMesh and delivers custom software systems.",
      "foundingLocation": {
        "@type": "Place",
        "@id": "https://hfltech.in/#mysuru",
        "name": "Mysuru, Karnataka, India",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Mysuru",
          "addressRegion": "Karnataka",
          "addressCountry": "IN"
        }
      },
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Mysuru",
        "addressRegion": "Karnataka",
        "addressCountry": "IN"
      },
      "founder": { "@id": "https://hfltech.in/#founder" },
      "sameAs": [githubUrl],
      "knowsAbout": [
        "AI Agent Orchestration",
        "Human-in-the-Loop AI",
        "Workflow Automation",
        "Software Engineering",
        "AI Systems"
      ]
    },
    {
      "@type": "Person",
      "@id": "https://hfltech.in/#founder",
      "name": "Pavan Kumar BN",
      "url": "https://hfltech.in/company",
      "sameAs": [founderUrl]
    }
,    {
      "@type": "SoftwareApplication",
      "@id": "https://hfltech.in/#agentmesh",
      "name": "AgentMesh",
      "alternateName": "AgentMesh by HFL Tech",
      "applicationCategory": "DeveloperApplication",
      "operatingSystem": "Web",
      "url": "https://hfltech.in/agentmesh",
      "creator": { "@id": "https://hfltech.in/#organization" },
      "description": "An AI agent orchestration system with a browser-based reference runtime demonstrating execution lifecycle, scoped tool authorization and human approval simulation. See the documentation for current capabilities and implementation limits."
    }
  ]
};

const schemaTag = '<script type="application/ld+json">' + JSON.stringify(organization) + '</script>';
const footerBlock = '<div class="hfl-entity-footer" style="margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.10)"><p style="margin:0 0 8px;color:#c7cbd2;font-size:12px">HFL Tech — AI Systems &amp; Workflow Automation Software | Mysuru, Karnataka, India</p><p style="margin:0 0 8px;font-size:11px;color:#8a8f98"><a href="' + githubUrl + '" rel="me">GitHub profile</a> · <a href="' + founderUrl + '" rel="me">Founder LinkedIn</a></p><p style="margin:0;font-size:11px;color:#8a8f98">© 2026 HFL Tech. All rights reserved.</p></div>';

const pageMetadata = {
  "/": {
    title: "HFL Tech | AgentMesh AI Orchestration & Workflow Software",
    description: "HFL Tech is a Mysuru-based software engineering company building AgentMesh, an AI agent orchestration reference with human approval controls, alongside custom software and workflow automation services."
  },
  "/agentmesh": {
    title: "AgentMesh by HFL Tech | Human-in-the-Loop AI Orchestration",
    description: "Explore AgentMesh by HFL Tech, a developer-focused AI agent orchestration system with a visible execution lifecycle, scoped tool permissions and human approval simulation."
  },
  "/agentmesh/runtime": {
    title: "AgentMesh by HFL Tech | Reference Runtime & Execution Tests",
    description: "Inspect the AgentMesh by HFL Tech browser reference runtime, deterministic self-tests, execution trace and documented implementation limits."
  },
  "/agentmesh-control": {
    title: "AgentMesh by HFL Tech | Deterministic Agent Control Lab",
    description: "Test the AgentMesh by HFL Tech browser reference runtime, inspect tool authorization and simulate human approval decisions in a local control lab."
  },
  "/docs": {
    title: "AgentMesh Documentation | Quickstart, Approval Gates & Security",
    description: "Read AgentMesh by HFL Tech developer documentation covering quickstart, execution lifecycle, human approval gates, audit traces and the reference runtime security model."
  },
  "/evidence": {
    title: "AgentMesh Evidence | Runtime Tests & Architecture | HFL Tech",
    description: "Inspect AgentMesh by HFL Tech reference runtime source, reproducible browser self-tests, approval behavior and documented implementation limits."
  },
  "/pricing": {
    title: "AgentMesh Pricing by HFL Tech | Developer, Team & Enterprise",
    description: "Compare published AgentMesh by HFL Tech plans, included allowances and enterprise enquiry options. Confirm current access and terms before purchase."
  },
  "/research": {
    title: "AI Systems Research & Agent Engineering | HFL Tech",
    description: "Explore HFL Tech research notes on applied AI, agent evaluation, software systems and internal coding and reasoning research."
  },
  "/company": {
    title: "HFL Tech Company | AI Software Engineering in Mysuru, India",
    description: "Learn about HFL Tech, a Mysuru, Karnataka-based software engineering company building AI systems, AgentMesh and custom digital products."
  }
};

function getMeta(html, key, attr = "name") {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${escaped}["'])[^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag?.match(/\bcontent=["']([^"']*)["']/i)?.[1] || "";
}

function upsertMeta(html, key, value, attr = "name") {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${escaped}["'])[^>]*>`, "gi");
  const tag = '<meta ' + attr + '="' + key + '" content="' + String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '">';
  if (re.test(html)) {
    re.lastIndex = 0;
    return html.replace(re, tag);
  }
  return html.replace(/<\/head>/i, tag + "</head>");
}

function upsertCanonical(html, url) {
  const tag = '<link rel="canonical" href="' + url + '">';
  const re = /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi;
  if (re.test(html)) {
    re.lastIndex = 0;
    return html.replace(re, tag);
  }
  return html.replace(/<\/head>/i, tag + "</head>");
}

function canonicalFromPath(relative) {
  const normalized = relative.split(path.sep).join("/");
  if (normalized === "index.html") return "https://hfltech.in/";
  if (normalized.endsWith("/index.html")) return "https://hfltech.in/" + normalized.slice(0, -"index.html".length);
  if (normalized.endsWith(".html")) return "https://hfltech.in/" + normalized.slice(0, -5);
  return "https://hfltech.in/";
}

function cleanExistingSchema(html) {
  return html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, tag => {
    const json = tag.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const parsed = JSON.parse(json);
      const hasOrganization = value => {
        if (!value || typeof value !== "object") return false;
        const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
        if (types.includes("Organization") || types.includes("LocalBusiness")) return true;
        return Object.values(value).some(hasOrganization);
      };
      return hasOrganization(parsed) ? "" : tag;
    } catch {
      return tag;
    }
  });
}

function normalize(html, relative) {
  const canonical = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["'][^>]*>/i)?.[1] || canonicalFromPath(relative);
  const canonicalUrl = canonical.startsWith("http") ? canonical : "https://hfltech.in" + canonical;
  const pathname = new URL(canonicalUrl).pathname || "/";
  const existingTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "HFL Tech | Software Engineering & AI Systems";
  const existingDescription = getMeta(html, "description").replace(/&amp;/g, "&").replace(/&quot;/g, '"' ) || "HFL Tech builds software engineering and AI systems from Mysuru, Karnataka, India.";
  const selected = pageMetadata[pathname] || {};
  const imageAltText = pathname.startsWith("/agentmesh") ? "AgentMesh by HFL Tech — AI agent orchestration and human approval controls" : "HFL Tech — AI systems and workflow automation software, Mysuru, Karnataka, India";
  const title = selected.title || existingTitle;
  const description = selected.description || existingDescription;

  html = cleanExistingSchema(html);
  html = upsertCanonical(html, canonicalUrl);
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, "<title>" + title.replace(/&/g, "&amp;") + "</title>");

  const common = {
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    googlebot: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    bingbot: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    author: "HFL Tech",
    publisher: "HFL Tech",
    "theme-color": "#0A0A0A",
    "geo.region": "IN-KA",
    "geo.placename": "Mysuru, Karnataka, India",
    "geo.position": "12.2958;76.6394",
    ICBM: "12.2958, 76.6394",
    "twitter:card": "summary_large_image",
    "og:site_name": "HFL Tech",
    "og:type": pathname.startsWith("/insights/") ? "article" : "website",
    "og:locale": "en_IN",
    "og:title": title,
    "og:description": description,
    "og:url": canonicalUrl,
    "og:image": ogImage,
    "og:image:type": "image/svg+xml",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": imageAltText,
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": ogImage,
    "twitter:image:alt": imageAltText
  };
  for (const [key, value] of Object.entries(common)) {
    const attr = key.startsWith("og:") ? "property" : "name";
    html = upsertMeta(html, key, value, attr);
  }

  if (!/<meta\b[^>]*charset=/i.test(html)) html = html.replace(/<head[^>]*>/i, match => match + '<meta charset="UTF-8">');
  if (!/<meta\b[^>]*name=["']viewport["']/i.test(html)) html = html.replace(/<head[^>]*>/i, match => match + '<meta name="viewport" content="width=device-width, initial-scale=1.0">');

  const imageAlt = "";
  html = html.replace(/<\/head>/i, schemaTag + imageAlt + "</head>");
  html = html.replace(/©\s*\d{4}\s+HFL Tech\. All rights reserved\./gi, "© 2026 HFL Tech. All rights reserved.");
  if (html.includes('class="hfl-entity-footer"')) {
    html = html.replace(/<div class="hfl-entity-footer"[\s\S]*?<\/div>/i, footerBlock);
  } else if (/<footer\b/i.test(html)) {
    html = html.replace(/<\/footer>/i, footerBlock + "</footer>");
  }
  return html;
}

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", ".render", "dist", "admin", "portal"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { await walk(full); continue; }
    if (!entry.isFile() || !entry.name.endsWith(".html") || entry.name === "auth.html") continue;
    const original = await readFile(full, "utf8");
    const relative = path.relative(root, full);
    const updated = normalize(original, relative);
    if (updated !== original) await writeFile(full, updated, "utf8");
  }
}
await walk(root);
console.log("HFL Tech global entity schema, indexing directives, geo metadata and social cards applied to public HTML pages.");
