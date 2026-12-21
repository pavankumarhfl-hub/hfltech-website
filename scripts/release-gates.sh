#!/usr/bin/env bash
set -euo pipefail

echo "[1/5] Scan every remaining HTML page for retired drafts, NGO/space claims and broken-auth notices"
if git grep -nEi '\[CONFIRM\]|working draft|Publication gate|HFLFOUNDER@GMAIL\.COM|ENTREPRENEUR|Entrepreneur arrangements|powers HFL Tech robotics|Superman|HFL Astra|4 lakh|3\.2 lakh|4,643|300 convictions|200 government schools|orphan|slum|Apply as a Volunteer|Experiment first\. Claim later\.|temporarily disabled while provider authentication|Message received|class="status[^"]*"[^>]*>SENT' -- '*.html'; then
  echo "FAIL: retired or unverified HTML content remains" >&2
  exit 1
fi

echo "[2/5] Check canonical pages share the unified header and footer"
for file in index.html services.html agentmesh-v2.html pricing-v2.html engineering-v2.html docs-v2.html research-v2.html company-v2.html contact-v2.html privacy-v2.html terms-v2.html cookies-v2.html refund-v2.html runtime-v2.html evidence.html 404.html not-found.html auth.html account.html agentmesh.html pricing.html company.html contact.html privacy.html documentation.html engineering.html research.html terms.html cookies.html refund-policy.html; do
  grep -Fq '<header class="site-head">' "$file" || { echo "FAIL: missing unified header in $file" >&2; exit 1; }
  grep -Fq '<footer class="site-footer">' "$file" || { echo "FAIL: missing unified footer in $file" >&2; exit 1; }
done

echo "[3/5] Check legacy redirects and direct legacy-page copies"
for source in /founder.html /projects.html /roadmap.html /flux-ai.html /education.html /volunteer.html /cyber.html /ecosystem.html /blog-hfl-ecosystem.html /astra-internships.html; do
  grep -Fq "source: ${source}" render.yaml || { echo "FAIL: missing redirect for ${source}" >&2; exit 1; }
done

echo "[4/6] Check canonical SEO and route files"
for route in / /agentmesh /services /pricing /engineering /docs /research /company /contact /privacy /terms /cookies /refund-policy; do
  grep -Fq "https://hfltech.in${route}" sitemap.xml || { echo "FAIL: missing sitemap route ${route}" >&2; exit 1; }
done
grep -q 'Sitemap: https://hfltech.in/sitemap.xml' robots.txt
grep -q 'Content-Security-Policy' render.yaml
grep -q 'Strict-Transport-Security' render.yaml
grep -q 'X-Content-Type-Options' render.yaml
grep -q 'X-Frame-Options' render.yaml
grep -q 'Referrer-Policy' render.yaml

echo "[5/6] Check high-risk credentials are not committed"
if git grep -nEI 'gsk_[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}' -- . ':!*.lock' ':!scripts/release-gates.sh'; then
  echo "FAIL: possible API secret found in repository" >&2
  exit 1
fi

echo "[6/6] Run deterministic AgentMesh runtime tests"
node scripts/test-agentmesh-runtime.cjs
echo "PASS: HFL Tech release gates"
