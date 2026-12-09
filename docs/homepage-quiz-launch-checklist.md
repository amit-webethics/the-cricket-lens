# Homepage and Cricket Quizzes launch review

## Implementation
- Homepage: hero, editor-selected feature cards (latest fallback when no featured articles), latest archive, quiz hub, daily challenge, news, records/category discovery, footer.
- Responsive navigation with search and quiz links. Existing IPL and records destinations preserved.
- Article and news archives, search metadata/quiz matching, canonical URLs, sitemap and JSON-LD.
- Three complete 10-question MCQ quizzes with ICC source links and explanations. Daily selection rotates by Asia/Kolkata date using the 30-question bank; it repeats after 30 days unless the bank changes.
- Completed daily answers stored locally, no accounts, rankings or paid mechanics. No automatic question generation.
- Home/news card local media variants use bounded WebP resizing with original fallback. External covers and GIFs remain unchanged.
- Existing article bodies untouched. Existing CMS-managed trust pages retained; privacy notice expanded for browser quiz storage and advertising.

## Verify before merge
- Run npm run typecheck, npm run test:quizzes, npm run test:cms and npm run build.
- Preview deployment: inspect homepage, articles/news archives, category navigation, search, footer, quiz hub and all three quizzes plus daily.
- Complete a quiz, verify scoring and answer feedback, replay, reload daily result, verify keyboard navigation and mobile widths 320/375/768.
- Review the 30 question/answer/source pairs with the publication's editor.
- Confirm no sample content appears publicly, all article/news links resolve, and trust-page content/contact is current.
- Confirm NEXT_PUBLIC_ALLOW_INDEXING for production only, test sitemap and robots and validate structured data.
- Use PageSpeed Insights on production and verify image rights, real-device rendering, accessibility and Core Web Vitals.
- Review AdSense: https://support.google.com/adsense/answer/48182 and https://support.google.com/adsense/answer/7299563. No ad units are rendered within quiz components; exclude /quizzes/ and its descendants in the AdSense Auto ads page exclusions and review GTM tags, because scripts loaded on prior client-side navigation may persist. Confirm appropriate consent configuration and actual cookie/data retention disclosures.
- Existing static export review build may require changes for dynamic archives and quizzes; Vercel server rendering is the intended production target.

No AdSense approval guarantee.
