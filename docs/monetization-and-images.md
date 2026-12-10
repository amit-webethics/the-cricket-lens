# Editorial images and monetisation

The site defaults to non-monetised operation. The direct AdSense loader is disabled unless the production environment variable SITE_MONETIZATION_ENABLED=true is set. The AdSense account verification meta tag and ads.txt remain in place; analytics are unaffected.

Only editor-confirmed official Getty embeds are exposed in the public article/news data while monetisation is off. Existing embed code stays in the CMS. If monetisation is enabled, public templates receive an empty Getty embed and use their normal featured-image or illustration fallback. Audit those fallback images separately: they must be appropriately licensed.

Before monetisation, review all advertising, sponsorship, paid promotion and affiliate arrangements, including tags managed outside the application (Google Tag Manager and provider dashboards). Set SITE_MONETIZATION_ENABLED=true before introducing monetisation, redeploy, and verify that no free Getty embeds are visible. If the site is noncommercial, also ensure no advertising tags are configured externally. Getty embeds are not general free-to-download photographs: use only eligible official viewers with attribution and current permission. See https://www.gettyimages.co.uk/resources/embed and https://www.gettyimages.co.uk/company/terms.

No database migration is needed. Test: node --import tsx --test tests/monetization.test.ts
