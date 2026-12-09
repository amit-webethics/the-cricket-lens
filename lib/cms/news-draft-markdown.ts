import {DraftMarkdownError, draftMarkdownTemplate} from './draft-markdown';
import type {MarkdownArticle} from './draft-markdown';
import {NEWS_SUMMARY_MAX, wordCount} from './news';

export const newsDraftMarkdownTemplate = draftMarkdownTemplate.split('\n---\n')[0]
  .replace('An original article headline', 'An original news headline')
  .replace('an-original-article-headline', 'an-original-news-headline')
  .replace('Write a short introduction for the article.', 'Write an original sidebar summary of up to 250 words.')
  .replace('Test Cricket, Analysis', 'Test Cricket, News');

export function importedNewsContent(article: MarkdownArticle & {minutes: number}) {
  if (wordCount(article.description) > NEWS_SUMMARY_MAX) {
    throw new DraftMarkdownError(article.title + ' — Keep the Short introduction within 250 words.');
  }
  const primary = article.sources[0];
  if (!primary) throw new DraftMarkdownError(article.title + ' — Add at least one HTTPS source under Sources and notes.');
  return {
    title: article.title,
    description: article.description.slice(0, 500),
    summary: article.description,
    newsSections: article.sections.map(section => ({
      heading: section.heading, content: section.body.join('\n\n'), format: 'plain' as const,
    })),
    minutes: article.minutes,
    sourceLabel: primary.label,
    sourceUrl: primary.url,
    sources: article.sources,
    ...(article.tags.length ? {tags: article.tags} : {}),
    ...(article.seoTitle === undefined ? {} : {seoTitle: article.seoTitle}),
    ...(article.seoDescription === undefined ? {} : {seoDescription: article.seoDescription}),
  };
}
