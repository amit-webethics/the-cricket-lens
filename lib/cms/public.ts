import {cache} from 'react';
import {eligibleGettyEmbed,monetizationEnabled} from '../monetization';
import {cleanSeriesLabel} from './series-label';
import {connection} from 'next/server';
import {listEntries,listPublicSummaries,findPublishedEntry} from './db';
import {unstable_cache} from 'next/cache';
import type {Kind,Entry} from './schema';
import {articles as samples,Article} from '../articles';
import type {ArticleGroupFields} from './article-groups';
export type PublicArticle=Article&ArticleGroupFields&{id?:string;series?:string;scorecard?:string;author?:string;authorBio?:string;authorRole?:string;imageUrl?:string;imageAlt?:string;imageCredit?:string;gettyEmbed?:string;publishedAt?:string;createdAt?:string;updatedAt?:string;sources?:{label:string;url:string}[];correctionNote?:string;seoTitle?:string;seoDescription?:string;seoKeywords?:string;ogTitle?:string;ogDescription?:string;socialImage?:string;featured?:boolean;tags?:string[]};
// Cache public-only rows across requests. Keep request APIs outside cached functions.
const entries=(kind:Kind,summary=false)=>unstable_cache(async()=>summary&&(kind==='articles'||kind==='news')?listPublicSummaries(kind):listEntries(kind,true),['public-cms-v2',kind,summary?'summary':'full'],{tags:['cms:'+kind],revalidate:kind==='news'?300:kind==='articles'?900:86400})();
const entryBySlug=(kind:'articles'|'news',slug:string)=>unstable_cache(async()=>findPublishedEntry(kind,slug),['public-story-v2',kind,slug],{tags:['cms:'+kind],revalidate:86400})();
function mapArticle(e:Entry,categories:Entry[],authors:Entry[]):PublicArticle{
 const d=e.data;const author=authors.find(a=>a.id===d.authorId);
 return {...d,sections:d.sections||[],gettyEmbed:eligibleGettyEmbed(d.gettyEmbed,d.gettyEmbedConfirmed,monetizationEnabled()),series:cleanSeriesLabel(d.series),id:e.id,slug:e.slug,title:e.title,category:categories.find(c=>c.id===d.categoryId)?.title||'Cricket',author:author?.title||'The Cricket Lens',authorRole:author?.data.role||'',authorBio:author?.data.bio||'',publishedAt:e.publishedAt,createdAt:e.createdAt,updatedAt:e.updatedAt,art:d.art||'stadium'} as PublicArticle;
}
function mapNews(n:Entry,categories:Entry[],authors:Entry[]):any{return {...n.data,gettyEmbed:eligibleGettyEmbed(n.data.gettyEmbed,n.data.gettyEmbedConfirmed,monetizationEnabled()),series:cleanSeriesLabel(n.data.series),slug:n.slug,title:n.title,publishedAt:n.publishedAt,updatedAt:n.updatedAt,author:authors.find(a=>a.id===n.data.authorId)?.title||'The Cricket Lens',authorBio:authors.find(a=>a.id===n.data.authorId)?.data.bio||'',category:categories.find(c=>c.id===n.data.categoryId)?.title||'Cricket news'};}
async function requestScope(){if(process.env.NEXT_STATIC_REVIEW!=='1')await connection();}
const references=cache(async()=>Promise.all([entries('categories'),entries('authors')]));
export const publicContent=cache(async(mode:'full'|'summary'='full')=>{await requestScope();
 if(!process.env.DATABASE_URL)return {articles:samples as PublicArticle[],news:[] as any[],categories:['Match Reports','Match Previews','Player Analysis','Opinions & Explainers'],pages:[] as any[],settings:null as any,sample:true};
 const [stories,news,[categories,authors],pages,settings]=await Promise.all([entries('articles',mode==='summary'),entries('news',mode==='summary'),references(),entries('pages'),entries('settings')]);
 const articles=stories.map(e=>mapArticle(e,categories,authors));
 articles.sort((a,b)=>Number(b.featured)-Number(a.featured)||new Date(b.createdAt||0).getTime()-new Date(a.createdAt||0).getTime());
 return {articles,news:news.map(n=>mapNews(n,categories,authors)),categories:categories.map(c=>c.title),pages:pages.map(p=>({...p.data,updatedAt:p.updatedAt})),settings:settings[0]?.data||null,sample:false};
});
export const publicArticle=cache(async(slug:string):Promise<PublicArticle|null>=>{await requestScope();if(!process.env.DATABASE_URL)return (samples.find(a=>a.slug===slug) as PublicArticle|undefined)??null;const [e,[categories,authors]]=await Promise.all([entryBySlug('articles',slug),references()]);return e?mapArticle(e,categories,authors):null;});
export const publicNews=cache(async(slug:string)=>{await requestScope();if(!process.env.DATABASE_URL)return null;const [e,[categories,authors]]=await Promise.all([entryBySlug('news',slug),references()]);return e?mapNews(e,categories,authors):null;});
export const publicPages=cache(async()=>{await requestScope();if(!process.env.DATABASE_URL)return [] as any[];return (await entries('pages')).map(p=>({...p.data,updatedAt:p.updatedAt}));});
export const publicSettings=cache(async()=>{await requestScope();if(!process.env.DATABASE_URL)return null;return (await entries('settings'))[0]?.data??null;});
