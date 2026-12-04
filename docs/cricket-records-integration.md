# Cricket Records — Phase 1
Development foundation only; do not merge or enable production imports until the populated provider response, all-time semantics, pagination, and data storage/display rights are verified.

- Provider: cricbuzz-cricket2.p.rapidapi.com. Categories and filter IDs from the supplied response.
- Separate provider host from the existing featured-score integration (cricbuzz-cricket.p.rapidapi.com); verify subscription/credential scope in RapidAPI.
- Server environment: RAPIDAPI_RECORDS_KEY (optional separate key), RAPIDAPI_RECORDS_REQUEST_LIMIT (default 45, configurable up to 90 in a rolling 24-hour window), CRICKET_RECORDS_ENABLED (false unless explicitly enabled after rights confirmation).
- First import target: 45 all-time datasets, then 45 current-year datasets if quota permits. Historical and filtered datasets need a persistent prioritized queue.
- The response supplied so far has headers and filter metadata but no player rows. The parser's populated values fixture is synthetic, NOT an authenticated API sample. It rejects unknown/empty rows to preserve existing data.
- Existing Cricsheet records pages and JSON files remain unchanged in this foundation. The sitemap already includes only /records/.
- Next: confirm populated row schema and pagination, wire admin UI and protected sync endpoint, add persistent automatic queue, build single theme-aware DB-only public page, redirect old format index routes (retain existing player and match detail URLs unless separately agreed).
- Run npm run typecheck and node --import tsx --test tests/cricket-records.test.ts before merging. Run npm run db:migrate against a development database first.
