# AgentMesh UPI billing deployment

This release adds a Razorpay-hosted, UPI-only checkout and 30-day subscription entitlement records. Payment status is confirmed server-side; the browser never grants access.

## Required Render API environment variables

Provision a managed PostgreSQL database and attach its connection string as `DATABASE_URL` to the AgentMesh API web service. No Render Postgres instance is currently provisioned in the connected workspace. Then set these on the AgentMesh API web service (not the static website):

- `DATABASE_URL` — managed PostgreSQL connection string.\n- `RAZORPAY_KEY_ID` — Razorpay Key ID (public identifier).
- `RAZORPAY_KEY_SECRET` — Razorpay API secret. Store only in Render environment variables.
- `RAZORPAY_WEBHOOK_SECRET` — a separate webhook signing secret configured in Razorpay.
- `AGENTMESH_PLAN_BASIC_INR` — Basic plan price in whole INR rupees.
- `AGENTMESH_PLAN_PRO_INR` — Pro plan price in whole INR rupees.
- `AGENTMESH_PLAN_PRO_MAX_INR` — Pro Max plan price in whole INR rupees.

The public pricing page currently displays the published USD list prices. The INR amounts above are the actual amounts charged to Indian UPI customers. HFL must choose and configure those INR amounts; this code deliberately does not invent an exchange rate or silently convert prices.

## Razorpay Dashboard

1. Activate a Razorpay Payment Gateway merchant account and complete its KYC/onboarding.
2. Create separate Test Mode credentials first. Add the three Razorpay variables to Render using Test Mode values.
3. Add a webhook endpoint: `https://agentmesh-hfltech-api.onrender.com/billing/webhook`.
4. Set the webhook secret to the exact value stored in `RAZORPAY_WEBHOOK_SECRET`.
5. Subscribe to the `payment.captured` event.
6. Test UPI Intent checkout, payment capture, duplicate webhook delivery and failed/cancelled payments.
7. After successful tests and merchant approval, replace Test Mode credentials with Live Mode credentials and configure the Live Mode webhook separately.

Razorpay documentation:
- https://razorpay.com/docs/payments/payment-gateway/quick-integration/integration-steps
- https://razorpay.com/docs/webhooks

## API

- `GET /billing/config` — readiness metadata.
- `POST /billing/orders` — authenticated server-side order creation; client supplies only a plan slug.
- `POST /billing/verify` — authenticated checkout signature and captured-payment verification.
- `POST /billing/webhook` — raw-body HMAC verification and idempotent captured-payment processing.
- `GET /billing/me` — authenticated subscription status.

The FastAPI service creates `agentmesh_orders`, `agentmesh_subscriptions` and `razorpay_webhook_events` tables automatically at startup when `DATABASE_URL` is available.

## Subscription behavior in this release

A successful captured payment activates 30 days of access. A subsequent successful payment extends from the current expiry date. Renewal is currently a customer-initiated monthly UPI payment. This is **not** an automatic recurring UPI AutoPay mandate. Auto-renew mandates require a separately approved recurring-payment integration and explicit customer mandate consent.

## Go-live blockers to clear

- Confirm the three INR plan prices.
- Complete Razorpay merchant activation and configure Live Mode secrets in Render.
- Provision PostgreSQL and set `DATABASE_URL` on the Python FastAPI API service.\n- Public account access is currently hard-disabled (`ACCOUNT_STORAGE_READY = False`) and account sessions are in-memory. Billing intentionally remains unavailable until persistent account storage and authenticated sessions are implemented and enabled.
- The current public account UI is marked invite-only; enable authenticated customer access only after the account/auth routes and subscription lifecycle have been tested end-to-end.
- Add cancellation, refund and customer-support operational procedures before taking live recurring business.
