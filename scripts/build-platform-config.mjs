import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const config = {
  supabaseUrl: process.env.SUPABASE_URL || "https://bgzcckqlhsrdqexktsvi.supabase.co",
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_xWsmzvWFJd7sVjNJBmTmtg_Dxn0XY6H",
  posthogProjectToken: process.env.POSTHOG_PROJECT_TOKEN || "",
  posthogApiHost: process.env.POSTHOG_API_HOST || "https://us.i.posthog.com",
  emailSignupWithoutConfirmation: process.env.HFL_EMAIL_SIGNUP_NO_CONFIRM === "true"
};

const output = `// Generated at build time. Only browser-safe public keys belong here.
window.HFL_PLATFORM_CONFIG = Object.freeze(${JSON.stringify(config, null, 2)});
`;
await writeFile(new URL("../assets/platform-config.js", import.meta.url), output, "utf8");
console.log("HFL platform browser configuration generated.");

const root = new URL("../", import.meta.url);
async function injectAnalytics(dir, relative = "") {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if ([".git","node_modules",".render","dist","admin","portal"].includes(entry.name)) continue;
    const absolute = path.join(dir, entry.name);
    const rel = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) { await injectAnalytics(absolute, rel); continue; }
    if (!entry.isFile() || !entry.name.endsWith(".html") || entry.name === "auth.html") continue;
    let html = await readFile(absolute, "utf8");
    const tags = [];
    if (!html.includes("/assets/platform-config.js")) tags.push('<script src="/assets/platform-config.js" defer></script>');
    if (!html.includes("/assets/hfl-platform.js")) tags.push('<script type="module" src="/assets/hfl-platform.js"></script>');
    if (!html.includes("/assets/unified-shell.js")) tags.push('<script src="/assets/unified-shell.js" defer></script>');
    if (!html.includes("/assets/unified-shell.css")) html = html.replace("</head>", '<link rel="stylesheet" href="/assets/unified-shell.css"></head>');
    html = html.replace("<div class=\"card\" style=\"margin-top:18px\"><span class=\"eyebrow\">IMPORTANT</span><p>Online checkout, published subscription quotas, final product prices and service-level commitments are not presented here as active offers. They will be published only after billing, delivery and support arrangements are confirmed.</p></div>", "<section class=\"section\" style=\"padding:36px 0 0\"><div class=\"section-head\"><span class=\"eyebrow\">ENGAGEMENT OPTIONS</span><h2>Choose the work. We will scope the engagement.</h2><p class=\"lead\">Product access and business plans are discussed directly with our team. Engineering projects are quoted against requirements, delivery milestones and support needs.</p></div><div class=\"grid\"><article class=\"card\"><h3>Websites & full-stack applications</h3><p>Product websites, customer portals, dashboards and web applications.</p><a href=\"/contact?topic=quote\">Request a quote ↗</a></article><article class=\"card\"><h3>Custom AI & automation</h3><p>AI integrations, workflow automation, internal tools and API connections.</p><a href=\"/contact?topic=quote\">Discuss a project ↗</a></article><article class=\"card\"><h3>Cybersecurity & cloud engineering</h3><p>Security engineering, infrastructure setup, deployment and ongoing support.</p><a href=\"/contact?topic=quote\">Scope an engagement ↗</a></article></div></section><section class=\"section\"><div class=\"shell prose faq\"><span class=\"eyebrow\">BILLING & ENGAGEMENT FAQ</span><h2>Before you begin</h2><details><summary>How is a software project priced?</summary><p>We prepare a written scope with deliverables, exclusions, milestones, timeline and payment schedule before work begins.</p></details><details><summary>Can I request a custom enterprise plan?</summary><p>Yes. Use the direct inquiry portal and select Enterprise Plans so the team can review your requirements.</p></details><details><summary>Are Agent Mesh and Flux plans available for immediate checkout?</summary><p>Contact HFL Tech to confirm current access, plan terms and onboarding before making a payment.</p></details><details><summary>When do I pay for an engineering project?</summary><p>Payment milestones and applicable taxes are stated in the approved proposal before the engagement starts.</p></details></div></section>")
      .replaceAll("AgentMesh", "Agent Mesh")
      .replaceAll("Flux AI", "Applied AI R&D")
      .replaceAll("does not imply that every listed capability is currently available.", "For current access, supported capabilities and onboarding information, contact the HFL Tech team.")
      .replaceAll("<option>Security Disclosure</option>", "<option>Privacy & Data Request</option><option>Security Disclosure</option>")
      .replaceAll("<option>Enterprise Plans</option>", "<option>Flux Business Automation</option><option>Enterprise Plans</option>")
      .replaceAll("privacy@hfltech.in", "/contact?topic=privacy")
      .replaceAll("contact@hfltech.in", "/contact")
      .replaceAll("security@hfltech.in", "/contact?topic=security")
      .replaceAll("hflfounder@gmail.com", "/contact")
      .replaceAll(">Leave this field empty</label>", "></label>")
      .replaceAll("Flux AI: internal R&D · NOT A RELEASE", "Applied AI R&D")
      .replaceAll("Flux AI research · INTERNAL R&D · NOT A RELEASE", "Applied AI R&D")
      .replaceAll('href="mailto:/contact?topic=privacy">/contact?topic=privacy</a>', 'href="/contact?topic=privacy">Privacy &amp; Data Request Portal</a>')
      .replaceAll('href="mailto:/contact">/contact</a>', 'href="/contact">HFL Tech Direct Inquiry Portal</a>')
      .replaceAll("For privacy questions or requests, email ", "For privacy questions or requests, use the ")
      .replaceAll("by emailing ", "through the ")
      .replace("<p class=\"lead\">Contact HFL Tech about AgentMesh, enterprise plans, custom software, AI engineering and technical partnerships.</p>", "<p class=\"lead\">Submit your request through our secure direct inquiry portal. Your message is routed to the relevant HFL Tech team for review.</p>")
      .replaceAll("does not prove production scale, customer usage, revenue, benchmark superiority or deployment outside this website.", "The interactive reference demonstrates lifecycle execution and policy decisions in a controlled browser environment.");
    const fluxResearchCard = '<article class="card"><h3>Flux AI research</h3><p>An internal R&D track exploring AI coding and reasoning systems; not a released product.</p><div class="mini-visual">INTERNAL R&D · NOT A RELEASE</div></article>';
    const appliedResearchCard = '<article class="card"><h3>Applied AI R&D</h3><p>Research into code reasoning, evaluation harnesses and multi-step orchestration.</p><div class="mini-visual">RESEARCH · EVALUATION · SYSTEMS</div></article>';
    html = html.replace(fluxResearchCard, appliedResearchCard)
      .replace('<article class="card"><span class="eyebrow">SPACE TECHNOLOGY</span><h3>HFL Astra</h3><p>A separate HFL space-technology initiative with dedicated technical application tracks.</p><a href="/astra-careers.html">Astra opportunities ↗</a></article>', "")
      .replace(' · <a href="/astra-careers.html">HFL Astra</a>', "")
      .replace("Talk with HFL Tech about AgentMesh, custom AI systems or software engineering.", "Start with Agent Mesh, deploy Flux, or partner with HFL Tech on custom software engineering.")
      .replace('"knowsAbout":[', '"contactPoint":{"@type":"ContactPoint","contactType":"sales","url":"https://hfltech.in/contact"},"knowsAbout":[');
    if (relative === path.join("pricing", "index.html") && !html.includes('"@type":"FAQPage"')) {
      const faqSchema = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"How is a software project priced?","acceptedAnswer":{"@type":"Answer","text":"HFL Tech prepares a written scope with deliverables, exclusions, milestones, timeline and payment schedule before work begins."}},{"@type":"Question","name":"Can I request a custom enterprise plan?","acceptedAnswer":{"@type":"Answer","text":"Yes. Submit an Enterprise Plans inquiry through the HFL Tech direct inquiry portal."}},{"@type":"Question","name":"Are Agent Mesh and Flux plans available for immediate checkout?","acceptedAnswer":{"@type":"Answer","text":"Contact HFL Tech to confirm current access, plan terms and onboarding before payment."}},{"@type":"Question","name":"When do I pay for an engineering project?","acceptedAnswer":{"@type":"Answer","text":"Payment milestones and applicable taxes are stated in the approved proposal before the engagement starts."}}]}</script>';
      html = html.replace("</head>", faqSchema + "</head>");
    }
    if (tags.length && html.includes("</body>")) html = html.replace("</body>", tags.join("") + "</body>");
    // Normalize public markup before publishing; preserve arrows only on external links.
    html = html
      .replace(/(>[^<]*?)\b0[1-9]A?\s*\/\s*/g, "$1")
      .replace(/<p>\s*<strong>Typical outcome:<\/strong>[\s\S]*?<\/p>/gi, "")
      .replace(/<div class="mini-visual">[\s\S]*?<\/div>/g, "")
      .replaceAll("GET /v1/workflows · 200 OK · 42ms", "")
      .replaceAll("TRUST BOUNDARY / VERIFIED", "")
      .replaceAll("BUILD · TEST · OBSERVE", "")
      .replaceAll("MODEL → CONTEXT → TOOL", "")
      .replaceAll("SOURCE ─ POLICY ─ ACTION", "")
      .replaceAll("INTERNAL R&D · NOT A RELEASE", "")
      .replaceAll("finance@example.com", "finance@acme.internal")
      .replace(/,?\s*"simulated"\s*:\s*true\s*,?/g, "")
      .replace(/(<a\b[^>]*href=(["'])(?!https?:\/\/)[^"']*\2[^>]*>)([\s\S]*?)(<\/a>)/gi, (match, open, quote, body, close) => open + body.replace(/\s*↗/g, "") + close)
      .replace(/(<button\b[^>]*>)([\s\S]*?)(<\/button>)/gi, (match, open, body, close) => open + body.replace(/\s*↗/g, "") + close)
      .replace(/<span class="status-pill">Systems operational<\/span>\s*·\s*/g, "");
    // Version shared shell assets so desktop browsers cannot keep stale navigation or styles.
    html = html
      .replaceAll('/assets/unified-shell.js"', '/assets/unified-shell.js?v=20261224-navfix2"')
      .replaceAll('/assets/unified-shell.css"', '/assets/unified-shell.css?v=20261224-navfix2"');
    await writeFile(absolute, html, "utf8");
  }
}
await injectAnalytics(new URL("../", import.meta.url).pathname);


// Generate SEO-friendly static pages for approved and published HFL Tech articles.
await import("./build-editorial.mjs");
