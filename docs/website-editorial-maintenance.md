# GVB Tech website editorial maintenance

## Cadence
- The market editorial desk publishes a verified closing edition after each completed Indian equity trading session, excluding holidays. Morning editions, if published, must explicitly state their observation time and that trading is in progress. Do not replace prior editions or imply live prices.
- Publish one substantial original journal article each week; review core public content, internal/external links, SEO and publication freshness alongside it. Do not manufacture a story or a content date merely to meet a schedule.
- On the homepage, newest market and journal entries are derived from the existing content files. Do not hardcode headlines, dates or manually reorder unrelated articles.

## Journal and editorial rules
Use `src/app/blog/articles.ts`, with a unique kebab-case slug, title, one of Automation, Applied AI, Analytics or Engineering, actual ISO publication timestamp with offset, and 4–6 meaningful heading/body pairs. Append newer articles first; retain existing article URLs. Older articles without a verified publication date may remain undated. Dates should never be guessed.
Examples must be explicitly hypothetical unless verifiable first-party evidence exists. Sources are required for contemporary factual claims; prefer primary or reliable named sources. Use clear Indian English. No invented metrics, clients, testimonials, product readiness, admissions, hiring, investment recommendations or guaranteed outcomes.
See `docs/markets-editorial.md` for market-specific rules.

## Weekly quality pass
- Review the homepage, About, service pages, portfolio, careers, contact, brochure landing page, journal, markets, public tools, shop destination, sitemap and robots. Check active URLs, link text, dates, canonical metadata, current company details, and meaningful actions.
- Keep live software, research prototypes, public demonstrations and commissioned engagements distinct. Do not change company identity, contact information, external brochure PDF, inventory, legal terms or private software/authentication based on assumptions. Flag those for owner review when necessary.
- Preserve all existing user edits, private admin functions and analytics privacy controls. No external email or social-media publication without explicit permission.
- Read the current branch and use a non-forced update with concurrency protection. Validate schemas, run tests/typecheck/lint/build when available, then verify Vercel production status and affected public URLs. Document blockers; do not claim successful publication without verification.
- Maintain the editorial schedule, source quality, and content accuracy rather than rewriting pages for the sake of an update.
