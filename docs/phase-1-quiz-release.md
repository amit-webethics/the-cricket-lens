# Phase 1 — rapid-fire quizzes and Instagram promotion

## Deployment order
1. Run `npm ci`, `npm run test:quizzes`, `npm run typecheck` and `npm run build`.
2. Apply `db/012_quiz_timing.sql` to the intended database before deploying the new app. It is included in `npm run db:migrate`; take a backup before production migrations. Do not run against production just for preview testing.
3. Deploy a preview connected to a staging database and verify the checklist below. Existing completed results are retained, and historical elapsed times remain unknown.

## Acceptance checks
- Starting a ranked quiz shows a countdown (default 60 seconds); the admin can set each existing quiz to 15–600 seconds.
- Selecting an option advances immediately, and no correct answers, source references, explanations or live scores are returned during play.
- Refresh resumes the stored attempt with its original deadline; new timed attempts cannot reset the clock.
- At expiry, a client finish request (or later resume) finalizes server-recorded answers only. Missing/late answers earn zero; score and elapsed time are computed on the server.
- Test slow connection, retries, double clicks, refresh and expiry, including a late answer. Pending client requests can be lost on refresh; test and improve resilience before release.
- Leaderboards rank score descending, timed duration ascending, then completion date. Untimed results are placed after timed results of the same score.
- Admin Quiz management displays timing settings and leaderboard results; old result moderation remains intact.
- Admin Instagram posts accepts both existing published blog articles and quizzes; quiz promotion opens with a generated 1080 × 1350 JPEG, editable caption and a prepare/publish flow.
- Configure the existing `INSTAGRAM_ACCESS_TOKEN` in the correct Vercel environment, test account status, confirm the intended account, and explicitly approve a test post. The bio link should point to the quiz hub; ordinary Instagram feed captions generally do not provide clickable links.
- No live Instagram post is required for automated tests. The API must not expose participant emails or automatically post any participant result without consent.

## Deferred Phase 1 work
Database question bank, quiz CRUD/import, per-question timing, daily scheduling overrides, guest mode, archived daily links, automated Instagram queue and duplicate protection, connection OAuth UI, token refresh, consent and per-attempt publishing, and result-card image generation are follow-up increments. The existing quiz library is retained for this initial change. A changed timer applies to new attempts; fair competition across duration changes still requires a future leaderboard rules decision.
