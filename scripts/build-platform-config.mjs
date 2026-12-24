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
      .replaceAll("configured mail service providers deliver operational or enquiry-related email.", "Website hosting is provided through Render. Enquiry submissions are processed by HFL Tech application services.")
      .replace("<p class=\"lead\">Contact HFL Tech about AgentMesh, enterprise plans, custom software, AI engineering and technical partnerships.</p>", "<p class=\"lead\">Submit your request through our secure direct inquiry portal. Your message is routed to the relevant HFL Tech team for review.</p>")
      .replaceAll("not a production API contract", "Architecture reference for the HFL Tech Agent Runtime")
      .replaceAll("not a published production API schema", "Reference schema for the HFL Tech Agent Runtime")
      .replaceAll("not the production AgentMesh API", "HFL Tech Agent Runtime reference")
      .replaceAll("does not prove production scale, customer usage, revenue, benchmark superiority or deployment outside this website.", "The interactive reference demonstrates lifecycle execution and policy decisions in a controlled browser environment.")
      .replaceAll("not a claim that every component is deployed in every HFL Tech product.", "Engineering choices are selected to match the requirements and operating context of each system.");
    if (tags.length && html.includes("</body>")) html = html.replace("</body>", tags.join("") + "</body>");
    await writeFile(absolute, html, "utf8");
  }
}
await injectAnalytics(new URL("../", import.meta.url).pathname);
