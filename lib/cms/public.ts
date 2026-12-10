import {cache} from 'react';
import {eligibleGettyEmbed,monetizationEnabled} from '../monetization';
import {cleanSeriesLabel} from './series-label';
import {connection} from 'next/server';
import {listEntries} from './db';
import {articles as samples,Article} from '../articles';
import type {ArticleGroupFields} from './article-groups';
export type PublicArticle=Article&ArticleGroupFields&{id?:string;series?:string;scorecard?:string;author?:string;authorBio?:string;authorRole?:string;imageUrl?:string;imageAlt?:string;imageCredit?:string;gettyEmbed?:string;publishedAt?:string;createdAt?:string;updatedAt?:string;sources?:{label:string;url:string}[];correctionNote?:string;seoTitle?:string;seoDescription?:string;seoKeywords?:string;ogTitle?:string;ogDescription?:string;socialImage?:string;featured?:boolean;tags?:string[]};
export const publicContent=cache(async()=>{if(process.env.NEXT_STATIC_REVIEW!=='1')await connection();
 if(!process.env.DATABASE_URL)return {articles:samples as PublicArticle[],news:[] as any[],categories:['Match Reports','Match Previews','Player Analysis','Opinions & Explainers'],pages:[] as any[],settings:null as any,sample:true};
 const [stories,news,categories,authors,pages,settings]=await Promise.all(['articles','news','categories','authors','pages','settings'].map(k=>listEntries(k as any,true)));
 const monetized=monetizationEnabled();
 const articles:PublicArticle[]=stories.map(e=>{const d=e.data;const author=authors.find(a=>a.id===d.authorId);return {...d,gettyEmbed:eligibleGettyEmbed(d.gettyEmbed,d.gettyEmbedConfirmed,monetized),series:cleanSeriesLabel(d.series),id:e.id,slug:e.slug,title:e.title,category:categories.find(c=>c.id===d.categoryId)?.title||'Cricket',author:author?.title||'The Cricket Lens',authorRole:author?.data.role||'',authorBio:author?.data.bio||'',publishedAt:e.publishedAt,createdAt:e.createdAt,updatedAt:e.updatedAt,art:d.art||'stadium'} as PublicArticle});
 articles.sort((a,b)=>Number(b.featured)-Number(a.featured)||new Date(b.createdAt||0).getTime()-new Date(a.createdAt||0).getTime());
 return {articles,news:news.map(n=>({...n.data,gettyEmbed:eligibleGettyEmbed(n.data.gettyEmbed,n.data.gettyEmbedConfirmed,monetized),series:cleanSeriesLabel(n.data.series),slug:n.slug,title:n.title,publishedAt:n.publishedAt,updatedAt:n.updatedAt,author:authors.find(a=>a.id===n.data.authorId)?.title||'The Cricket Lens',authorBio:authors.find(a=>a.id===n.data.authorId)?.data.bio||'',category:categories.find(c=>c.id===n.data.categoryId)?.title||'Cricket news'})),categories:categories.map(c=>c.title),pages:pages.map(p=>({...p.data,updatedAt:p.updatedAt})),settings:settings[0]?.data||null,sample:false};
});

// Shared layout needs only settings; do not load every article/news item on Records navigation.
export const publicSettings=cache(async()=>{if(process.env.NEXT_STATIC_REVIEW!=='1')await connection();if(!process.env.DATABASE_URL)return null;return (await listEntries('settings',true))[0]?.data??null;});
