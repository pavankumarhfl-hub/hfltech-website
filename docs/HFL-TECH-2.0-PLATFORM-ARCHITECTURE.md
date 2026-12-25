# HFL Tech 2.0 — Platform Architecture

Status: Supabase project is active; core schema, private storage buckets and public intake function are deployed. Website end-to-end QA and production wiring remain pending.

## 1. Product and system boundaries

- Public website: existing static multi-page site hosted by Render from GitHub.
- HFL Tech services: website development, application engineering, custom software, e-commerce, cybersecurity, AI engineering, automation, cloud/DevOps, design and maintenance.
- Agent Mesh: general-purpose AI assistant for everyday users.
- Flux: entrepreneur/business workflow automation product.
- HFL Astra: separate space-technology initiative and recruitment track.
- Customer portal, internal CRM, recruitment dashboard and executive analytics: authenticated application surfaces backed by Supabase.
- Existing volunteer-management backend: remain isolated; do not repurpose it as the customer CRM.

## 2. Recommended stack — free-first

| Layer | Service | Responsibility |
|---|---|---|
| Source control | GitHub | Code, reviews, migrations and deployment history |
| Existing web hosting | Render | Public HFL Tech website and existing service |
| Database/API | Supabase Postgres | Leads, applications, customers, projects, support and reporting aggregates |
| Authentication | Supabase Auth | Staff, recruiter and customer sign-in |
| File storage | Supabase Storage | Private CVs, project documents and customer attachments |
| Server logic | Supabase Edge Functions | Validated form intake, uploads, email triggers, webhooks and privileged operations |
| Product analytics | PostHog | Pageviews, funnels, acquisition, conversion and privacy-masked session replay |
| Search visibility | Google Search Console | Search queries, impressions, clicks, indexing and sitemap health |
| Email delivery | Resend | Lead confirmations, application receipts, staff notifications and portal messages |
| Search Console analysis | Existing GSC Wizard connection | SEO reporting and analysis from Search Console data |

Do not add a second CRM SaaS at the start. Build the HFL workflow in Supabase first, then connect a dedicated CRM only if pipeline needs justify it.

## 3. Database domains

### Identity and access
- `profiles`: auth user ID, display name, email, phone, status, timestamps.
- `staff_memberships`: profile ID, organization, role, active status.
- Roles: `owner`, `admin`, `sales`, `recruiter`, `project_manager`, `support`, `finance`, `customer`.
- Authorization roles must be stored in trusted server-managed app metadata or a protected membership table, never user-editable profile metadata.

### Sales CRM
- `leads`: person/company, contact channels, service category, budget band, brief, source, consent, owner, stage, created/updated timestamps.
- `lead_activities`: calls, emails, meetings, notes, status changes and next follow-up.
- `lead_attachments`: private file object key, filename, size, MIME type, uploader and lead reference.
- Pipeline stages: `new`, `contacted`, `qualified`, `proposal_sent`, `negotiation`, `won`, `lost`, `spam`.
- Every quote request gets a durable lead record and a reference number.

### Recruitment
- `job_openings`: department, role, location/remote status, employment type, description, eligibility, active dates and publication state.
- `applications`: opening, applicant contact details, education/experience summary, portfolio, consent, status and timestamps.
- `application_files`: private CV/portfolio object keys and metadata; never public URLs.
- `application_events`: submitted, reviewed, shortlisted, interview, offer, rejected, withdrawn.
- Application stages: `submitted`, `screening`, `shortlisted`, `interview`, `offer`, `hired`, `rejected`, `withdrawn`.
- HFL Tech and HFL Astra must have distinct department and role tags.

### Customer delivery
- `customers`: customer profile and billing/contact metadata.
- `projects`: customer, project code, scope summary, status, owner, start/due dates.
- `project_members`: customer/staff access to each project.
- `project_updates`: milestones, progress, decisions and client-visible updates.
- `project_files`: private deliverables and attachments.
- `support_tickets`: requester, project, category, priority, status and assigned team.
- `ticket_messages`: ticket conversation and attachments.
- `invoices` and `payments`: references and payment-provider IDs only; never store card data.

### Analytics and governance
- `website_events`: optional first-party conversion events needed for internal CRM attribution. Keep this separate from PostHog raw event analytics.
- `consent_records`: consent purpose, policy version, timestamp and withdrawal.
- `audit_logs`: staff actions on leads, applications, projects, files and account roles.
- `notification_outbox`: queued email/notification jobs with retry state and idempotency key.

## 4. Website event taxonomy

Track these events with a consistent `event_name`, `occurred_at`, `anonymous_id`, `session_id`, `page_path`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign` and non-sensitive context:

- `page_view`
- `service_detail_viewed`
- `quote_cta_clicked`
- `lead_form_started`
- `lead_form_submitted`
- `career_role_viewed`
- `career_apply_started`
- `application_submitted`
- `resume_uploaded`
- `customer_signup_completed`
- `project_portal_opened`
- `support_ticket_created`

Never send names, email addresses, phone numbers, CV content, passwords, access tokens, private messages or other sensitive form fields to PostHog. Use an opaque event/lead reference for conversion joins where necessary. Respect consent preferences and mask form inputs in session replay.

## 5. Private file upload rules

- Create private Storage buckets: `candidate-resumes`, `lead-attachments`, `project-files`.
- Store only object keys and metadata in Postgres.
- Validate file extension, MIME type and size server-side; begin with PDF/DOC/DOCX and a 10 MB per-file cap.
- Generate short-lived signed download links after checking the user's role and relationship to the record.
- Never place CVs or customer files in the public website repository or a public bucket.
- Add malware scanning before files are opened by staff; quarantine unscanned uploads.
- Define a retention and deletion schedule for unsuccessful applicants and customer attachments.

## 6. Security and access model

- Enable Row Level Security on every exposed table.
- Public users can submit validated forms through server functions but cannot list or read other submissions.
- Customers can read only their own customer record, project memberships, updates, tickets and files.
- Recruiters can access recruitment records; sales can access leads; project managers can access assigned projects; support can access assigned tickets.
- Only owner/admin can manage staff memberships and privileged configuration.
- Never ship Supabase service-role/secret keys to the browser.
- Use server-side validation, rate limits, spam controls, CSRF/origin checks where relevant, audit logs and least-privilege storage policies.
- Use MFA for staff accounts and short-lived signed links for private downloads.

## 7. Dashboards

### Executive overview
- Unique visitors, sessions and pageviews by date.
- Top landing pages, traffic sources, geography and device.
- Service-page interest and quote CTA clicks.
- Form starts, submissions, conversion rate and abandoned forms.
- New leads by service category and pipeline stage.
- Applications by department, role and recruitment stage.
- Active projects, overdue milestones, open tickets and response times.

### Sales CRM
- Lead inbox, filters, assignment, follow-up reminders, activity history, quote status and conversion reports.

### Recruitment
- Open roles, applicant list, CV preview/download through signed URLs, reviewer notes, stage changes and interview scheduling.

### Customer portal
- Project status, milestones, updates, files, invoices/payment status and support tickets.

### SEO monitor
- Search Console clicks, impressions, CTR, average position, queries, landing pages, indexing status and sitemap errors.
- Search Console metrics are not the same as total site visits; combine them with PostHog analytics.

## 8. Setup order

1. Supabase project `hfltech-platform` is created in the India region (`ap-south-1`) under HFL organization `Hfl. Org`.
2. Supabase is connected in ChatGPT. Database schema, storage and Edge Functions are available for maintenance.
3. PostHog is connected; a project named `Default project` exists but has not yet received HFL website events. Confirm that it is the intended HFL Tech analytics project before its project token is added to the site.
4. Google Search Console access through the connected analytics service is currently blocked because its trial ended; renew that service or use Search Console directly. Verify `hfltech.in` and submit `https://hfltech.in/sitemap.xml`.
5. Resend is connected but currently has zero verified domains. Verify `hfltech.in` as a sending domain and configure SPF, DKIM and DMARC records.
6. Core SQL migrations, RLS policies, private buckets, public intake Edge Function, initial admin dashboard and customer portal have been created. Configure PostHog and Resend, assign the first platform owner, and finish end-to-end testing.
7. Test with synthetic leads, test CVs and separate test accounts before any real applicant/customer data is collected. The public forms are not yet verified through a live browser submission.
8. Upgrade from free hosting/storage before relying on it for production recruitment or customer documents. The current Render `hfltech` service still tracks `main`, has no platform environment variables and has automatic deployment disabled; PR changes are not live.

## 9. Free-tier reality

Free tiers are appropriate for development and an initial low-volume pilot, not an excuse to skip backups, access controls or retention. Supabase Free currently lists 500 MB database, 1 GB file storage, 50,000 monthly active users and 500,000 Edge Function invocations; projects can pause after one week of inactivity and Free does not include automatic backups. PostHog currently lists 1 million analytics events and 5,000 session recordings monthly on its free tier. Resend currently lists 3,000 emails/month and a 100/day limit on Free. Re-check vendor pricing before launch because quotas can change.

## 10. Production acceptance criteria

- Lead form persists once, produces a reference ID and sends an acknowledgement plus staff alert.
- Applicant can upload a CV; file is private, validated, downloadable only by authorized recruiters and logged.
- Recruiter can move an application through stages and add internal notes.
- Customer can sign in and see only their own projects, updates, files and tickets.
- Sales can manage leads and follow-ups without access to candidate CVs or unrelated customer records.
- Admin dashboard reports traffic and conversion without exposing visitor PII.
- Every privileged change is audited.
- Backups, restore test, rate limits, abuse controls, email delivery monitoring and privacy notices are in place.
- Existing volunteer-management workflows and the approved production website remain unaffected.


## 11. Implementation status — 24 December 2026

- Supabase project `hfltech-platform` is `ACTIVE_HEALTHY` in Mumbai (`ap-south-1`).
- 22 public tables are present with RLS enabled.
- Private Storage buckets created: `candidate-resumes` (10 MB), `lead-attachments` (20 MB), `project-files` (50 MB).
- Edge Function `public-intake` is active (version 4). It accepts lead and recruitment submissions, validates consent, file types/sizes and file signatures, uploads resumes privately, creates reference numbers, records consent and uses a database-backed IP-hash rate limit. It can send team and applicant email notifications after Resend is configured.
- Resend domain `hfltech.in` has been created in the account, but DNS verification is still pending. Email notifications remain queued until the GoDaddy DNS setup is approved and server-side Resend settings are configured.
- Uploaded resumes remain quarantined with `scan_status = pending`; the recruitment dashboard does not expose download links until a malware-scanning process marks a file clean. A scanning service is not yet connected.
- Initial staff dashboard at `/admin` and customer portal at `/portal` are in the development branch.
- Database audit triggers record changes to leads, applications, projects, support tickets, staff memberships and invoices.
- Latest Supabase security/performance/health advisor check returned zero warnings.
- No real submissions, production browser tests, customer access tests or restore tests have been performed yet.
- The first owner account still needs to be created and assigned the `owner` role.
- PostHog's connected `Default project` is not yet confirmed as HFL Tech's intended project; no website events have been ingested.
