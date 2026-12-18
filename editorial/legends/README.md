# Cricket Legends: editorial draft queue

This is a **private review branch**, not a live-content publishing pipeline. The queue contains twelve player profiles and twelve iconic moments. The first completed draft is Kapil Dev. Do not merge this editorial branch or change the public site until the owner has reviewed the draft(s).

## Editorial workflow

- Read queue.json and select the next three queued entries. Do not regenerate or overwrite a draft-ready or reviewed item. A draft is ready for editorial review, not verified or published.
- Research each entry using genuine accessible, reputable sources (ICC, official boards, established scorecards and archives). Paraphrase sources; do not copy articles. Cross-check all numerical, historical and record claims; qualify historical records, date ranges, men's/women's and other format distinctions. Unknown fields remain null or empty, and disputed figures are flagged for review.
- Player JSON must match the current main-branch lib/legends/schema.ts Legend data contract. Use status draft and verified false. Write a compelling, original biography, at least 7 substantive sections across story, milestone, moment and legacy, source links per block, verified snapshot statistics by format, achievements, descriptive SEO, and photo metadata if reusable rights are confirmed. See Kapil Dev for the first example. A player draft is importable through the existing Admin → Cricket Legends → New legend → Import structured JSON draft → Load into editor → Save draft. Do not save directly to production.
- Moments JSON should use a separate contract (see moment-format.md). These are editorial prep for future dedicated detail pages; they are not a player import.
- A photograph used in a draft must be genuinely reusable and credited with original source and licence. Do not use unverified copyrighted photographs, hotlink publisher originals or treat a different-match photograph as the actual event. Use small static external previews when possible and label contextual photographs with their actual date/event. The site owner confirmed publication permission for the replacement Kapil Dev portrait sourced via kapil.dev on 18 December 2026. Use this credited portrait; the trophy photograph remains pending clearance.
- Keep the operational scope restricted to the GitHub review branch and these draft paths. No Neon connection or database write, media upload, API subscription, external cricket API request, site deployment, admin authentication, production merge or changes to app code. This is compatible with unattended cloud runs using connected GitHub.
- Batch commits atomically: add the new draft JSONs, update the associated queue statuses only after actual draft content is successfully committed, preserving earlier statuses and any human changes. Keep a concise run summary and list blocked items. If a GitHub approval or access is required, report it and stop. Do not claim successful completion without checking the commit or files.
- Once all 24 entries are draft-ready, stop editorial generation and report the review branch. No further work is authorized by this queue.

## Initial draft review notes

- Kapil Dev: 1983 trophy image is pending; the owner-approved playing-era portrait and licensed museum jersey are documented. The portrait's original photographer has not been independently identified. The Test bowling average and catches are left blank pending additional reliable statistical verification; career totals are grounded in ICC/BCCI. Confirm all sources and exact record figures in admin before publishing.
- Drafts are original editorial working copy, not automatically approved for public use.

The branch-only `vercel.json` disables deployments for `editorial/legends-drafts` to avoid preview builds and their incidental database usage. Do not merge it to main; this is a review and transfer branch only.
