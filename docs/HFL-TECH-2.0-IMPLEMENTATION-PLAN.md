# HFL Tech 2.0 — Implementation Plan

## Chosen approach
Hybrid: preserve the existing static multi-page public website and its established routes; build the customer portal, CRM and SEO monitor as separately permissioned application modules. Do not replace the public site with a framework migration solely for novelty.

## Production safety
- Production branch: `main`; current work stays on `hfltech-2-0-commercial-foundation`.
- Preserve the previously approved public pages, existing URLs, redirects, brand identity and working integrations.
- Do not merge or deploy automatically.
- PR #41 (`agentmesh-linear-grade-overhaul`) remains separate and must be reviewed independently; do not merge it as a shortcut.
- Validate the live site and Render configuration before any production change.

## Phase 1 — Commercial foundation
- Position HFL Tech as a software engineering and technology services company.
- Present Agent Mesh as the general-purpose AI assistant direction for everyday users and Flux as the entrepreneur/business workflow automation product direction.
- Publish dedicated HFL Tech careers/internships and HFL Astra space-technology application pages; use clear application routes and avoid implying unverified compensation or guaranteed vacancies.
1. Expand the service catalogue with clear deliverables, target customers, engagement process and enquiry calls to action.
2. Keep products separate from services; accurately label AgentMesh availability and Flux AI research status.
3. Improve project enquiry intake and lead-source attribution only after confirming the receiving API and mail delivery.
4. Add real portfolio/case studies only when verified project evidence is available.

## Phase 2 — Lead management
- Enquiry capture, consent, spam protection and lead source.
- CRM pipeline: New → Contacted → Qualified → Proposal → Negotiation → Won/Lost.
- Assignment, notes, follow-up reminders, proposal records and conversion reporting.
- Role-based access; audit sensitive actions.

## Phase 3 — Customer portal
- Customer identity and organization membership.
- Projects, milestones, approved quotations, orders, invoices, files and support tickets.
- Secure customer-level data isolation and protected file access.
- Payment provider integration only after business, refund, tax and reconciliation processes are defined.

## Phase 4 — SEO intelligence
- Google Search Console and GA4 integrations.
- Page/indexing monitoring, organic traffic, query and conversion reporting.
- Technical crawl checks, PageSpeed/Core Web Vitals and uptime alerts.
- Rank tracking only through an explicitly selected rank-tracking data source; Search Console average position is not live ranking.
- Weekly reports and alerts.

## Architecture direction
- Keep public pages static and SEO-friendly.
- Use a modular backend and PostgreSQL for CRM/portal data.
- Enforce server-side authorization and row-level data isolation.
- Separate public, customer and staff permissions.
- Store secrets in hosting environment variables, never in source control.
- Prefer a modular monolith initially over microservices.

## Current branch work
- Added expanded commercial service catalogue and product positioning.
- Added `flux.html`, `careers.html` and a separate `astra-careers.html`.
- Added careers/product routes and sitemap entries.
- Career application forms prepare an email locally and require the applicant to attach their CV; they are not represented as server-side submissions. A proper recruitment database and staff dashboard remain future work.

## Acceptance criteria
- Existing public routes and redirects remain intact.
- No unsupported claims about launched products, client results, security coverage or service availability.
- Enquiry submissions are actually received and visible to authorized staff.
- Customer data is isolated by account/organization.
- Admin actions are permission-checked and audited.
- Payment states are verified server-side through provider webhooks.
- SEO metrics are sourced from connected tools, not fabricated.
- Changes are tested on a branch/preview before production.
