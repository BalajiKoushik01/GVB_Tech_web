# Deployment and incident runbook

## Release checklist

1. Open a feature-branch pull request; require TypeScript, lint, unit tests, audit and production build checks to pass on the **exact head SHA**.
2. Open the Vercel preview for that SHA. Validate home, services, portfolio details, blog, careers, contact, company profile access, privacy/terms, `sitemap.xml` and `robots.txt`.
3. Test 320/375/768/1024/1440 CSS-pixel widths, mobile menu, brand navigation to home, Tab/Shift-Tab focus, Escape/close interactions and reduced-motion behavior.
4. Only with **authorised synthetic data** and configured MongoDB, test one contact submission and confirm exactly one new record in `gvb-tech.enquiries`. Also test failure behavior with missing configuration.
5. If AI is enabled, test provider failures, response times, and usage budgets. If not enabled, verify the unavailable message.
6. Confirm domains, Cloudflare DNS/proxy settings, WAF, cache bypass for APIs, certificates and `Full (strict)` HTTPS.
7. Obtain explicit owner sign-off before merging or promoting to production. Record the approved SHA and reviewer.
8. After deployment, confirm Vercel `READY`, the public domain's deployed SHA, key pages, security response headers, live form behavior and error logs.

## Rollback

Use Vercel's dashboard to redeploy or promote the **last known-good deployment** after owner approval. A Git revert alone may not immediately change the active production alias. Verify the actual production domain after rollback. If an API or third party is causing harm, additionally restrict the specific route at Cloudflare while investigating.

## Incident triage

| Symptom | First checks | Action |
| --- | --- | --- |
| Build fails | Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` under Node 22 | Resolve errors on the branch; do not skip failing checks |
| Contact returns 500 | Vercel runtime logs, environment scope, MongoDB connectivity and permission | Keep the visitor-controlled email/WhatsApp fallback visible |
| Chat returns 503 | `GOOGLE_GENERATIVE_AI_API_KEY` absent or not scoped to environment | Configure correctly or leave the assistant disabled |
| Chat returns 500 | Provider model availability, quota, credentials, network and logs | Check `GVB_GEMINI_MODEL` and usage; do not expose raw upstream errors |
| Cloudflare 52x or redirect loop | DNS records, Vercel domain verification, proxy and Full (strict) TLS | Correct one layer at a time; do not guess IP addresses |
| Stale site | Vercel build SHA, production alias, Cloudflare cache behavior | Confirm the actual served deployment; do not indiscriminately cache HTML |
| Excessive API usage | Cloudflare analytics, WAF and provider billing | Enforce edge rate limits and provider budget protection |

## Release record

| Date | Approved SHA | Preview URL | Tests and devices | Approver | Production confirmation |
| --- | --- | --- | --- | --- | --- |
| _Fill before release_ | | | | | |

See [deployment architecture](deployment-cloudflare-vercel.md) for DNS/Cloudflare specifics and [quality checklist](quality-review.md) for manual testing.

### Private workspace

The public Admin link opens /admin/workspace. The route verifies the existing
Finance Desk session on the server. Signed-out visitors are sent to /admin.
Finance records and permissions remain in Finance Desk. The workspace is a
navigation page and does not access finance records or create a second set of roles.
On a canonical-domain test environment, verify sign-in, authorization, logout
and denied access with approved test accounts before production promotion.

### Business intelligence and privacy-aware attribution

The private website dashboard at `/admin/website` shows 7- and 30-day anonymous
daily rollups, specific public-page performance, recognized acquisition channels
and marketing campaigns, approximate focused time, viewport/scroll/time bands,
observed section transitions, named feature and enquiry actions, and confirmed
enquiry demand by selected service. Its aggregate CSV export requires the same
admin authentication and excludes enquiry contacts and session identifiers.

Promotional links support these fixed campaign values: `public-tools`,
`daily-markets`, `journal`, `services`, and `portfolio`. For example:
`https://gvbtech.in/tools/workflow-estimator?utm_source=linkedin&utm_medium=social&utm_campaign=public-tools`.
Only the recognized category is retained; unrecognized tags and original query
strings or referrer paths are discarded. Attribution is in-memory for the
document, and may be lost on reload or outside the site.

Basic analytics stores daily aggregate counters, not visitor-specific histories.
The current budget remains 30 intervals per day and 60-day retention. One
interval covers a visible page stint; measured active time is rounded down to
ten seconds and capped at five minutes. Reports identify date-range coverage
and capped days; counts are observations rather than exact unique visitors,
conversion journeys or sales. Overall visitor estimates and country/device
information remain in Vercel Analytics. Optional detailed anonymous session
statistics require explicit opt-in; the privacy page supports disabling analytics
and respects supported browser privacy signals. Contact information is kept
separately in the enquiry inbox and is not joined to the analytics data.
