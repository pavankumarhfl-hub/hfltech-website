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
    html = html.replaceAll("AgentMesh", "Agent Mesh")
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
      .replaceAll("by emailing ", "through the ");
    if (tags.length && html.includes("</body>")) html = html.replace("</body>", tags.join("") + "</body>");
    await writeFile(absolute, html, "utf8");
  }
}
await injectAnalytics(new URL("../", import.meta.url).pathname);
