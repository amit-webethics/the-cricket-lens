import {database} from './db';
import {unstable_cache} from 'next/cache';
import {publicContent} from './public';
import type {PublicArticle} from './public';
import {articleSlides,selectHomepageSlides} from './homepage-slides';
import type {HeadlineSlide} from './homepage-slides';
import {z} from 'zod';
export type {HeadlineSlide} from './homepage-slides';
export const homepageNewsInput=z.object({mode:z.enum(['automatic','manual']),storyIds:z.array(z.uuid()).max(5)}).refine(v=>new Set(v.storyIds).size===v.storyIds.length,'Choose distinct articles').refine(v=>v.mode!=='manual'||v.storyIds.length>0,'Choose at least one article in manual mode');
async function readSettings(){
 const [settings]=await database()<{mode:'automatic'|'manual';story_ids:string[]}[]>`SELECT mode,story_ids FROM cms_homepage_news WHERE singleton=true`;
 return settings;
}
export async function homepageNewsAdmin(){
 const [content,settings]=await Promise.all([publicContent('summary'),readSettings()]);
 const candidates=articleSlides(content.articles);
 const selection=selectHomepageSlides(candidates,settings);
 return {...selection,candidates,legacySelection:settings?.mode==='manual'&&!selection.storyIds.length};
}
export async function saveHomepageNews(input:unknown){
 const data=homepageNewsInput.parse(input);const sql=database();
 if(data.mode==='manual'){
  const rows=await sql<{id:string}[]>`SELECT id FROM cms_records WHERE kind='articles' AND status='published' AND coalesce(data->>'label','')='' AND id::text IN (SELECT jsonb_array_elements_text(${sql.json(data.storyIds)}::jsonb))`;
  if(rows.length!==data.storyIds.length)throw new Error('Choose available published articles.');
 }
 await sql`INSERT INTO cms_homepage_news(singleton,mode,story_ids) VALUES(true,${data.mode},${sql.json(data.mode==='manual'?data.storyIds:[])}) ON CONFLICT(singleton) DO UPDATE SET mode=excluded.mode,story_ids=excluded.story_ids,updated_at=now()`;
 return homepageNewsAdmin();
}
export async function publicHomepageNews(articles:readonly PublicArticle[]):Promise<HeadlineSlide[]>{
 const candidates=articleSlides(articles);
 if(!process.env.DATABASE_URL)return candidates.slice(0,5);
 try{return selectHomepageSlides(candidates,(await unstable_cache(async()=> (await readSettings())??null,['homepage-slider-v2'],{tags:['cms:homepage-news'],revalidate:86400})())??undefined).slides}catch{return candidates.slice(0,5)}
}
