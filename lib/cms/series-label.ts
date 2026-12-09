// Markdown export labels are editorial metadata, not part of a public series name.
export function cleanSeriesLabel(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim()
    .replace(/\s*[-–—:]\s*(?:article|news)\s+drafts?\s*$/i, '')
    .replace(/^(?:article|news)\s+drafts?$/i, '')
    .trim();
}
