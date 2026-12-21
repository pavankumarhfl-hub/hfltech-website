#!/usr/bin/env bash
set -euo pipefail

# Release checks for the pages actually served by the canonical HFL Tech routes.
ACTIVE_FILES=(
  index.html services.html agentmesh-v2.html pricing-v2.html engineering-v2.html
  docs-v2.html research-v2.html company-v2.html contact-v2.html privacy-v2.html
  terms-v2.html cookies-v2.html refund-v2.html evidence.html
  assets/corporate-site.css assets/corporate-site.js render.yaml sitemap.xml robots.txt
)

echo "[1/4] Checking active production surface for draft copy and retired claims"
if git grep -nEi '\[CONFIRM\]|HFLFOUNDER@GMAIL\.COM|working draft|Publication gate|Entrepreneur arrangements|Superman|humanoid robotics|HFL Astra|4 lakh|3\.2 lakh|4,643|300 convictions|200 government schools|orphan|slum|Paid plans are not currently offered' -- "${ACTIVE_FILES[@]}"; then
  echo "FAIL: retired or unverified content remains in active production files" >&2
  exit 1
fi

echo "[2/4] Checking tracked files for likely committed API secrets"
if git grep -nEI 'gsk_[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}' -- . ':!*.lock' ':!scripts/release-gates.sh'; then
  echo "FAIL: possible API secret found in repository" >&2
  exit 1
fi

echo "[3/4] Checking canonical sitemap contains only the approved route set"
if grep -E '\.html|/education|/volunteer|/cyber|/ecosystem|/robotics|/astra' sitemap.xml; then
  echo "FAIL: legacy or non-software URL in sitemap" >&2
  exit 1
fi

echo "[4/5] Running deterministic AgentMesh runtime tests"
node scripts/test-agentmesh-runtime.cjs

echo "[5/5] Checking required canonical routes and security headers"
for route in / /agentmesh /services /pricing /engineering /docs /research /company /contact /privacy /terms /cookies /refund-policy; do
  grep -Fq "https://hfltech.in${route}" sitemap.xml || { echo "FAIL: missing sitemap route ${route}" >&2; exit 1; }
done
grep -q 'Content-Security-Policy' render.yaml
grep -q 'Strict-Transport-Security' render.yaml
grep -q 'X-Content-Type-Options' render.yaml
grep -q 'X-Frame-Options' render.yaml
grep -q 'Referrer-Policy' render.yaml

echo "PASS: canonical production-surface release gates"
