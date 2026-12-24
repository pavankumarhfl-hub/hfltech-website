import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const config = window.HFL_PLATFORM_CONFIG || {};
let supabase = null;
let posthog = null;
const ready = (async () => {
  if (config.supabaseUrl && config.supabasePublishableKey) {
    supabase = createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }
  if (config.posthogProjectToken) {
    const consent = localStorage.getItem("hfl_analytics_consent");
    if (consent === "accepted") {
      await loadPostHog();
    } else if (consent !== "rejected") {
      showAnalyticsConsent();
    }
  }
})();
async function loadPostHog() {
  if (posthog || !config.posthogProjectToken) return;
  try {
    const mod = await import("https://esm.sh/posthog-js@1");
    posthog = mod.default;
    posthog.init(config.posthogProjectToken, {
      api_host: config.posthogApiHost || "https://us.i.posthog.com",
      defaults: "2026-08-30",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      capture_performance: { web_vitals: true },
    });
  } catch (error) {
    console.error("HFL analytics initialization failed", error);
  }
}
function showAnalyticsConsent() {
  if (document.querySelector("#hfl-analytics-consent")) return;
  const banner = document.createElement("aside");
  banner.id = "hfl-analytics-consent";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-label", "Analytics preferences");
  banner.style.cssText = "position:fixed;z-index:9999;left:18px;right:18px;bottom:18px;max-width:620px;margin-left:auto;padding:18px 20px;border:1px solid rgba(255,255,255,.18);border-radius:14px;background:#111318;color:#f7f7f7;box-shadow:0 18px 60px rgba(0,0,0,.35);font:14px/1.5 system-ui,sans-serif";
  banner.innerHTML = '<strong>Help us improve HFL Tech</strong><p style="margin:6px 0 12px;color:#c4c8d0">Allow anonymous website analytics to help us understand visits and improve our pages. We do not send form details or resumes to analytics.</p><div style="display:flex;gap:9px;flex-wrap:wrap"><button type="button" data-consent="accept" style="padding:9px 14px;border:0;border-radius:8px;background:#f7f7f7;color:#111;font-weight:600">Allow analytics</button><button type="button" data-consent="reject" style="padding:9px 14px;border:1px solid #555;border-radius:8px;background:transparent;color:#f7f7f7">Reject</button><a href="/cookies" style="padding:9px 4px;color:#c4c8d0">Cookie policy</a></div>';
  banner.addEventListener("click", async event => {
    const button = event.target.closest("[data-consent]");
    if (!button) return;
    const choice = button.dataset.consent === "accept" ? "accepted" : "rejected";
    localStorage.setItem("hfl_analytics_consent", choice);
    banner.remove();
    if (choice === "accepted") await loadPostHog();
  });
  document.body.appendChild(banner);
}
function capture(name, properties = {}) {
  if (posthog) posthog.capture(name, properties);
}
function identify(user) {
  if (posthog && user?.id) posthog.identify(user.id);
}
function reset() {
  if (posthog) posthog.reset();
}
function statusFor(form) {
  return form.querySelector("[data-form-status]") || form.querySelector(".field-status") || form.querySelector("[aria-live]");
}
function setStatus(form, message, kind = "") {
  const el = statusFor(form);
  if (!el) return;
  el.textContent = message;
  el.className = kind ? `field-status ${kind}` : "field-status";
}
function setBusy(form, busy, label) {
  const button = form.querySelector('[type="submit"]');
  if (!button) return;
  if (busy) {
    button.dataset.originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = label || "Submitting…";
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalLabel || "Submit";
  }
}
function utm() {
  const q = new URLSearchParams(location.search);
  return { utm_source:q.get("utm_source")||"", utm_medium:q.get("utm_medium")||"", utm_campaign:q.get("utm_campaign")||"" };
}
async function invoke(body) {
  await ready;
  if (!supabase) throw new Error("The application service is not configured yet.");
  const { data, error } = await supabase.functions.invoke("public-intake", { body });
  if (error) {
    const detail = data?.message || error.message || "Submission failed. Please try again.";
    throw new Error(detail);
  }
  if (!data?.ok) throw new Error(data?.message || data?.error || "Submission failed.");
  return data;
}
function toBase64(file) {
  return file.arrayBuffer().then(buffer => {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    return btoa(binary);
  });
}
async function submitLead(fields) {
  const result = await invoke({ type:"lead", fields:{ ...fields, ...utm(), consent:fields.consent === true }, website:fields.website || "" });
  capture("hfl_lead_form_submitted", { service_category: String(fields.topic || "general").slice(0,80) });
  return result;
}
async function submitApplication(form, initiative) {
  const data = new FormData(form);
  const file = data.get("resume");
  if (!(file instanceof File) || !file.size) throw new Error("Please attach your resume.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Your resume must be 10 MB or smaller.");
  const allowed = new Set(["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
  if (!allowed.has(file.type)) throw new Error("Upload a PDF, DOC or DOCX resume.");
  const fields = {
    name:data.get("name"), email:data.get("email"), phone:data.get("phone") || "",
    track:data.get("track"), location:data.get("location") || "",
    education:data.get("education") || "", note:data.get("note") || "",
    portfolio:data.get("portfolio") || data.get("links") || "",
    linkedin:data.get("linkedin") || "", initiative,
    consent: data.get("consent") === "on"
  };
  const base64 = await toBase64(file);
  const result = await invoke({ type:"application", fields, file:{ filename:file.name, content_type:file.type, base64 }, website:data.get("website") || "" });
  capture("hfl_application_submitted", { initiative, application_track:String(fields.track).slice(0,100) });
  return result;
}
async function handleApplication(form, initiative) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    setBusy(form,true,"Uploading securely…");
    setStatus(form,"Uploading your application securely…");
    try {
      const result = await submitApplication(form,initiative);
      setStatus(form,`Application saved to the HFL Tech admin dashboard. Reference: ${result.reference_code}. No email was sent.`,"success");
      form.reset();
    } catch (error) {
      setStatus(form,error.message || "Unable to submit. Please try again.","error");
    } finally { setBusy(form,false); }
  });
}
function handleContact(form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    const fields = {
      name:d.get("name"), email:d.get("email"), phone:d.get("phone") || "",
      topic:d.get("topic"), company:d.get("company") || "", message:d.get("message"),
      consent:form.querySelector("#agree")?.checked === true,
      website:d.get("website") || ""
    };
    setBusy(form,true,"Submitting securely…");
    setStatus(form,"Saving your enquiry to the HFL Tech dashboard…");
    try {
      const result = await submitLead(fields);
      setStatus(form,`Your enquiry is saved in the HFL Tech admin dashboard. Reference: ${result.reference_code}. No email was sent.`,"success");
      form.reset();
    } catch (error) {
      setStatus(form,error.message || "Unable to submit. Please try again.","error");
    } finally { setBusy(form,false); }
  });
}
window.HFLPlatform = { ready, getClient:()=>supabase, submitLead, capture, identify, reset };
document.addEventListener("DOMContentLoaded", () => {
  const contact = document.querySelector("#contact-form");
  if (contact) handleContact(contact);
  const careers = document.querySelector("#application-form");
  if (careers) handleApplication(careers,"HFL Tech");
  const astra = document.querySelector("#astra-form");
  if (astra) handleApplication(astra,"HFL Astra Space Technology");
  document.querySelectorAll("a[data-role]").forEach(link => link.addEventListener("click", () => {
    const select = document.querySelector("#app-track, #a-track");
    if (select && [...select.options].some(option => option.value === link.dataset.role)) select.value = link.dataset.role;
  }));
});
