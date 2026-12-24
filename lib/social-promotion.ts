/** The Page-specific Meta Business Suite composer, verified in the signed-in Page. */
export const FACEBOOK_PAGE_COMPOSER = 'https://business.facebook.com/latest/composer/?asset_id=1491539947382435&context_ref=HOME&nav_ref=internal_nav&ref=biz_web_home_create_post';
export type PromotionChannel = 'instagram' | 'facebook' | 'whatsapp';
export type PromotionItem = { id: string; title: string; slug: string; description: string; cover: string; kind?: 'article' | 'news' | 'quiz'; date?: string };

export function promotionChannel(value: string | null): PromotionChannel {
  return value === 'facebook' || value === 'whatsapp' ? value : 'instagram';
}

export function promotionPath(item: PromotionItem) {
  const section = item.kind === 'quiz' ? 'quizzes' : item.kind === 'news' ? 'news' : 'articles';
  return '/' + section + '/' + encodeURIComponent(item.slug) + '/';
}

export function trackedPromotionUrl(path: string, platform: PromotionChannel, campaign: string) {
  const url = new URL(path, 'https://thecriclens.com');
  url.searchParams.set('utm_source', platform);
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}

export function promotionUrl(item: PromotionItem, platform: PromotionChannel) {
  return trackedPromotionUrl(promotionPath(item), platform,
    item.kind === 'quiz' ? 'cricket_quizzes' : item.kind === 'news' ? 'cricket_news' : 'cricket_articles');
}

/** Keep the tracked destination intact, even when a long CMS description needs trimming. */
export function promotionCaption(item: PromotionItem | undefined, platform: PromotionChannel) {
  if (!item) return '';
  const call = item.kind === 'quiz'
    ? (platform === 'instagram' ? 'Can you beat your friends? Play now — link in bio or Story link.' : 'Can you beat your friends? Play now — no sign-up needed.')
    : (platform === 'instagram' ? 'Read the full story — link in bio or Story link.' : 'Read the full story on The Cricket Lens.');
  const hashtags = item.kind === 'quiz' ? '#CricketQuiz #Cricket #TheCricketLens' : '#Cricket #TheCricketLens';
  const ending = [call, promotionUrl(item, platform), hashtags].join('\n\n');
  const available = Math.max(0, 2200 - ending.length - 2);
  const lead = [item.title, item.description].filter(Boolean).join('\n\n');
  const excerpt = lead.length > available ? lead.slice(0, Math.max(0, available - 1)).trimEnd() + '…' : lead;
  return [excerpt, ending].filter(Boolean).join('\n\n');
}
