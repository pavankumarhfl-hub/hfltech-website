import { writeFile } from "node:fs/promises";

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
