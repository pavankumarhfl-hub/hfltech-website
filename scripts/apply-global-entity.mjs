import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = new URL("../", import.meta.url).pathname;
const founderUrl = "https://in.linkedin.com/in/pavan-kumar-bn-7321a341a";
const organization = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://hfltech.in/#organization",
      "name": "HFL Tech",
      "legalName": "HFL Tech",
      "url": "https://hfltech.in/",
      "disambiguatingDescription": "AI workflow automation and deterministic agent orchestration software company based in Mysuru, Karnataka, India, creator of AgentMesh.",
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
      "knowsAbout": [
        "AI Agent Orchestration",
        "Human-in-the-Loop AI",
        "Workflow Automation",
        "Deterministic AI Guardrails"
      ]
    },
    {
      "@type": "Person",
      "@id": "https://hfltech.in/#founder",
      "name": "Pavan Kumar BN",
      "url": "https://hfltech.in/company",
      "sameAs": [founderUrl]
    }
  ]
};
const schemaTag = '<script type="application/ld+json">' + JSON.stringify(organization) + '</script>';
const footerBlock = '<div class="hfl-entity-footer" style="margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.10)"><p style="margin:0 0 8px;color:#c7cbd2;font-size:12px">HFL Tech — AI Systems &amp; Workflow Automation Software | Mysuru, Karnataka, India</p><p style="margin:0;font-size:11px;color:#8a8f98"><a href="https://github.com/pavankumarhfl-hub" rel="me">GitHub maintainer profile</a> · <a href="' + founderUrl + '" rel="author">Founder LinkedIn</a></p></div>';

function hasOrganizationType(value) {
  if (!value || typeof value !== "object") return false;
  const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
  if (types.includes("Organization") || types.includes("LocalBusiness")) return true;
  return Object.values(value).some(hasOrganizationType);
}
function normalize(html) {
  html = html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, tag => {
    const json = tag.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
    try { return hasOrganizationType(JSON.parse(json)) ? "" : tag; } catch { return tag; }
  });
  if (!html.includes('"@id":"https://hfltech.in/#organization"')) {
    html = html.replace(/<\/head>/i, schemaTag + '<meta property="og:image:alt" content="HFL Tech — AI systems and workflow automation software, Mysuru, Karnataka, India"></head>');
  }
  html = html.replace(/<span>©\\s*\\d{4}\\s+HFL Tech\\. All rights reserved\\.<\\/span>/i, "<span>© 2026 HFL Tech. All rights reserved.</span>");
  if (/<footer\\b/i.test(html) && !html.includes("hfl-entity-footer")) {
    html = html.replace(/<\\/footer>/i, footerBlock + "</footer>");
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
    const updated = normalize(original);
    if (updated !== original) await writeFile(full, updated, "utf8");
  }
}
await walk(root);
console.log("HFL Tech entity schema and footer identity applied to public HTML pages.");
