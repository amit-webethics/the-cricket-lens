# Iconic Moments editorial format

Save each file as a JSON object, with these keys:

- slug (same as the existing lib/legends/moments.ts slug)
- title, subtitle, year, date, venue, kind, teams (array)
- status: "draft"
- verified: false
- introduction (original short hook)
- blocks: array of at least 6 objects, each with type ("story", "milestone", "moment", or "legacy"), heading, date, body (array of original paragraphs), sourceUrl (actual HTTPS source), and images (optional array of documented licensed photo metadata)
- facts: array of objects with label, value, sourceUrl; distinguish match result, individual score, context and format
- turningPoints: array of objects with label, description, sourceUrl
- sources: array of objects with label, url; verify each source supports the associated claim
- seoTitle, seoDescription
- mediaNotes: array of notes about pending archival photographs or contextual photo provenance

Do not add a live route or publish directly. Historical facts are not live API data. A "draft-ready" status only means ready for editorial review.
