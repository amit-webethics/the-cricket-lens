import {database} from './db';
import {liveQuizSocialItems} from '../quiz-social';

// The admin creates and downloads posts locally. No Meta credentials,
// publishing calls, media uploads or additional tables are necessary.
export async function handleInstagram(req: Request, path: string[]) {
  if (req.method === 'GET' && path.length === 1) {
    if (path[0] === 'quizzes') return {data: {items: await liveQuizSocialItems()}, status: 200};
    if (path[0] === 'content') {
      const items = await database()`
        SELECT id,title,slug,COALESCE(NULLIF(data->>'description',''),data->>'summary','') AS description,
          COALESCE(data->>'imageUrl','') AS cover,
          CASE WHEN kind='news' THEN 'news' ELSE 'article' END AS kind
        FROM cms_records WHERE kind IN ('articles','news') AND status='published'
        ORDER BY published_at DESC NULLS LAST, title
      `;
      return {data: {items}, status: 200};
    }
    if (path[0] === 'articles') {
      const items = await database()`
        SELECT id,title,slug,COALESCE(data->>'description','') AS description,
          COALESCE(data->>'imageUrl','') AS cover
        FROM cms_records WHERE kind='articles' AND status='published'
        ORDER BY published_at DESC NULLS LAST, title
      `;
      return {data: {items}, status: 200};
    }
  }
  return {data: {error: 'Instagram action not found.'}, status: 404};
}
