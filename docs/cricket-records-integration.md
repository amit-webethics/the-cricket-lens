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

## Queue implementation
- db/009 adds durable leased jobs, pause/resume and player IDs; cron runs at 04:00 UTC daily (09:30 IST), with bounded work and a rolling 24h records budget. No automatic external calls unless CRICKET_RECORDS_ENABLED=true.
- Automatically seeds all-time and current-year tables, unfiltered prior years, all-time/current-year team and opponent tables, and all-time head-to-head. Historical combined filters are not bulk-seeded pending provider coverage; admin can enqueue individual selections. Seven-day target refresh for base/current datasets protects import capacity; actual cadence depends on quota and backlog.
- Populated sample documented by a third-party gateway describes a leading player ID; parser accepts and stores this separately. Exact subscribed-host response still unverified. Unknown/empty row shape stops automatic batches rather than consuming quota blindly.
- Admin manual batch runs max eight jobs within a bounded execution window. Cron requires CRON_SECRET and a Vercel runtime supporting maxDuration=300. Confirm hosting plan and preview deployment configuration.
- Tests: node --import tsx --test tests/cricket-records.test.ts tests/cricket-record-queue.test.ts. No database or authenticated API tests have run yet.

### Admin API diagnostics
Both read-only tests reserve one request in the same rolling 24-hour ledger as imports. Category requests target /stats/v1/topstats; record tests use the currently selected filters. No dataset is written. The diagnostics show HTTP and embedded provider status, allowlisted response headers, quota and sanitized response shape/error messages. Credentials and arbitrary raw response bodies are not displayed. No location override is sent. The last captured quota in the admin panel is session-local and reflects the provider's response, not the application's separate rolling budget.

### Resumable imports and saved records
Bulk all-time/current-year imports check the database for existing nonempty snapshots and skip them without reserving provider requests. Manual single-selection refreshes intentionally fetch again. Automatic queue initialization and execution reconcile previously stored datasets and schedule refreshes from their real stored timestamps. Existing snapshots remain available even if provider synchronization is disabled; set `CRICKET_RECORDS_PUBLIC_ENABLED=false` to hide public records independently (for example, if display permissions are suspended). The authenticated admin inventory and saved-selection preview read PostgreSQL only, without consuming API quota.
