import {database} from './db';
import {z} from 'zod';

export type HeadlineSlide={id:string;title:string;source:string;url:string;published:string};
export const homepageNewsInput=z.object({mode:z.enum(['automatic','manual']),storyIds:z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(5)}).refine(v=>new Set(v.storyIds).size===v.storyIds.length,'Choose distinct stories').refine(v=>v.mode!=='manual'||v.storyIds.length>0,'Choose at least one story in manual mode');

function safeStory(row:{id:string;data:Record<string,unknown>;source_url:string}):HeadlineSlide|null{
 try{
  const url=new URL(row.source_url);
  if(url.protocol!=='https:'||!['cricbuzz.com','www.cricbuzz.com'].includes(url.hostname)||url.username||url.password)return null;
  const title=typeof row.data.title==='string'?row.data.title.trim().slice(0,220):'';
  if(!title)return null;
  const published=typeof row.data.published==='string'&&Number.isFinite(Date.parse(row.data.published))?new Date(row.data.published).toISOString():'';
  return {id:row.id,title,source:'Cricbuzz',url:url.toString(),published};
 }catch{return null}
}
export async function homepageNewsAdmin(){
 const sql=database();
 const [settings]=await sql<{mode:'automatic'|'manual';story_ids:string[]}[]>`SELECT mode,story_ids FROM cms_homepage_news WHERE singleton=true`;
 const rows=await sql<{id:string;data:Record<string,unknown>;source_url:string}[]>`SELECT id,data,source_url FROM cms_collected WHERE state<>'dismissed' ORDER BY created_at DESC LIMIT 500`;
 const candidates=rows.map(safeStory).filter((v):v is HeadlineSlide=>v!==null).sort((a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0));
 const mode=settings?.mode||'automatic';
 const storyIds=settings?.story_ids||[];
 const manualRows=storyIds.length?await sql<{id:string;data:Record<string,unknown>;source_url:string}[]>`SELECT id,data,source_url FROM cms_collected WHERE state<>'dismissed' AND id IN (SELECT jsonb_array_elements_text(${sql.json(storyIds)}::jsonb))`:[];
 const all=new Map<string,HeadlineSlide>();
 for(const slide of [...candidates,...manualRows.map(safeStory).filter((v):v is HeadlineSlide=>v!==null)])all.set(slide.id,slide);
 const chosen=storyIds.flatMap(id=>{const story=all.get(id);return story?[story]:[]});
 const cutoff=Date.now()-72*60*60*1000;
 const automatic=candidates.filter(s=>s.published&&Date.parse(s.published)>=cutoff).filter((s,i,items)=>items.findIndex(other=>other.title.toLowerCase()===s.title.toLowerCase())===i).slice(0,5);
 return {mode,storyIds,candidates:[...all.values()],slides:mode==='manual'?chosen:automatic};
}
export async function saveHomepageNews(input:unknown){
 const data=homepageNewsInput.parse(input);const sql=database();
 if(data.mode==='manual'){
  const rows=await sql<{id:string;data:Record<string,unknown>;source_url:string}[]>`SELECT id,data,source_url FROM cms_collected WHERE state<>'dismissed' AND id IN (SELECT jsonb_array_elements_text(${sql.json(data.storyIds)}::jsonb))`;
  if(rows.filter(safeStory).length!==data.storyIds.length)throw new Error('Choose available collected stories.');
 }
 await sql`INSERT INTO cms_homepage_news(singleton,mode,story_ids) VALUES(true,${data.mode},${sql.json(data.storyIds)}) ON CONFLICT(singleton) DO UPDATE SET mode=excluded.mode,story_ids=excluded.story_ids,updated_at=now()`;
 return homepageNewsAdmin();
}
export async function publicHomepageNews():Promise<HeadlineSlide[]>{if(!process.env.DATABASE_URL)return [];try{return (await homepageNewsAdmin()).slides}catch{return []}}
