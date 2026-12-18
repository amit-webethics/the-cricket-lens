# Cricket Legends: editorial and implementation plan

## Purpose
A permanent digital cricket museum for the men and women who shaped the game, drew spectators to grounds and served their countries. Career totals are evidence, not the sole reason for inclusion.

## Collection structure
- /legends/ — discovery and filters
- /legends/india/ — Gems of Indian Cricket
- /legends/world/ — Gems of World Cricket
- /legends/{collection}/{slug}/ — individual player exhibition
- /admin/legends/ — private profile management

## Release sequence
1. Foundation (this branch): independent editorial records, validated draft/publish/archive flow, optimistic edit revisions, cached lightweight indexes and single-profile reads, responsive player and collection templates, flexible content block builder, multiple photographs, timeline, format switching, records/achievements, source references and SEO.
2. Indian collection pilot: load and save the bundled Salim Durani draft from admin, review references/statistics and refine the narrative. Source and licence archival images before adding them; test each hero and gallery. Use the admin private preview, then publish explicitly.
3. Editorial production: curate a balanced list by era, role, nation and impact (including women's cricket and overlooked players). For each individual, collect an evidence packet, independently verify dates/figures, write an original narrative, create timeline blocks, identify licensed media, enter career totals and cite achievements. Import a structured JSON draft; verify and preview before publishing.
4. Extend after pilot approval: Markdown import, related stories, quiz linking, comparison/annual performance datasets, existing record-source player matching where identity is verified, publication scheduling, role/theme filtering, and video embeds only where permitted.
5. World collection: apply the same pipeline and visual template without introducing duplicate data models.

## Editorial checks
- Original text; no copying profiles or photographs from other publishers.
- At least one source, plus references for statistics, achievements and attributed quotes.
- Missing data stays blank; retired and historical players need no speculative modern-format figures.
- Each image requires its own publication rights confirmation, permission/licence notes, credit and alt text. Caption distinguishes historical photographs from illustrations.
- Pilot remains a draft until an editor explicitly verifies and publishes it. No image is included until clearance.

## Neon and API cost guardrails
- Separate table; no legend payload added to shared home, news, articles, quizzes or records queries.
- Lightweight published index projects only card metadata. A single detail query retrieves one profile. Admin list returns summaries, and one full record is read only during editing.
- Public data cache TTL 24 hours; targeted immediate expiration on changes to published profiles; saving a private draft does not invalidate public caches. No refresh cron, polling, new live RapidAPI calls or background imports. Career statistics stored as reviewed snapshots.
- Store image references, not image bytes inside legend records. Prefer compressed, correctly licensed WebP/JPEG files (target under 250 KB per uploaded image); reuse existing media URLs with fixed cached variants and lazy-load non-hero photos. The existing media endpoint still retrieves its stored image blob when CDN cache misses; avoid large originals and monitor transfer.
- Before any production rollout, measure baseline Neon public network transfer, then compare after pilot traffic and review cache hit rate/actual image transfers. Keep existing Neon plan and budget; do not upgrade automatically.

## Deployment checklist
- Apply db/015_cricket_legends.sql through the normal migration process (scripts/migrate.ts) against an appropriate preview database first.
- Run typecheck, test:legends and production build in the full checkout/CI. Check anonymous admin rejection, draft invisibility, edit conflicts, archival, cache invalidation, responsive layout, image rights enforcement and metadata.
- Do not merge to main or run a production migration automatically. Review the draft PR and visual preview first.

## Gallery-first launch (before profile publication)
- Website home: two compact featured portrait galleries; each links to its full collection. The Cricket Legends hub shows six featured players per collection.
- Indian directory: 53 players grouped by broad eras of contribution; World directory: 94 players across 11 cricket countries/teams. Search, group filters, and View more expand the local catalogue without database requests.
- Every listed player has a Coming soon detail route, excluded from indexing and sitemap; no public CMS biography queries while this mode is enabled. The three collection landing pages are included in the sitemap.
- Featured photographs use credited, scoped Creative Commons Wikimedia Commons thumbnail URLs with per-photo licence links and no Neon media lookup. Browser fallback is a monogram if loading fails; other players initially have text links. For a long-term rollout, mirror verified and compressed licensed images into static CDN assets if needed.
- The admin and full profile components are retained. LEGENDS_PROFILES_LIVE=1 is a future deployment switch, to be enabled only when approved profiles and image clearance are ready. No new migration is needed for the directory; no gallery image files or census data are stored in Neon.

## Iconic moments launch
- `/legends/moments/`: browse historical matches and individual brilliance by team and type. Four featured moments on the Legends hub; two lazy-loaded cards on the home page.
- `/legends/moments/{slug}/`: statically generated preview with a concise historical reference and Coming soon notice; noindex until the full editorial feature is reviewed.
- Catalogue is a small TypeScript module with source links and explicitly captioned contextual images. No Neon tables, API calls, polling, new admin flow or stored media blobs. Use licensed photographs only; artwork for events without a cleared photograph. Replace contextual photographs with authenticated event photographs as rights become available.
