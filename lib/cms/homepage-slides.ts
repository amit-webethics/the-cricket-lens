import type {PublicArticle} from './public';
export type HeadlineSlide={id:string;title:string;description:string;category:string;url:string;published:string;minutes:number;imageUrl:string;imageAlt:string;gettyEmbed?:string;art:string};
export function articleSlides(articles:readonly PublicArticle[]):HeadlineSlide[]{
 return articles.flatMap(article=>{
  if(!article.id||article.label||!article.slug||!article.title)return [];
  const published=article.publishedAt||article.createdAt||'';
  return [{id:article.id,title:article.title,description:article.description||'',category:article.category,url:'/articles/'+encodeURIComponent(article.slug)+'/',published:Number.isFinite(Date.parse(published))?published:'',minutes:article.minutes||0,imageUrl:article.imageUrl||'',imageAlt:article.imageAlt||'',...(article.gettyEmbed?{gettyEmbed:article.gettyEmbed}:{}),art:article.art||'stadium'}];
 }).sort((a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0));
}
export function selectHomepageSlides(candidates:readonly HeadlineSlide[],settings?:{mode:'automatic'|'manual';story_ids:string[]}){
 const byId=new Map(candidates.map(s=>[s.id,s]));
 const storyIds=[...new Set(settings?.story_ids||[])].filter(id=>byId.has(id)).slice(0,5);
 const mode=settings?.mode==='manual'&&storyIds.length?'manual':'automatic';
 const slides=mode==='manual'?storyIds.map(id=>byId.get(id)!):candidates.slice(0,5);
 return {mode,storyIds,slides};
}
