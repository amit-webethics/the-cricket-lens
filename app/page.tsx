import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import Home from '../components/Home';
import '../components/legends/legends.css';
import {publicHomepageNews} from '../lib/cms/homepage-news';
import {publicContent} from '../lib/cms/public';
import {absoluteUrl,SITE_URL} from '../lib/seo';

const title='The Cricket Lens | Cricket Analysis, Stories & Free Quizzes';
const description='Explore cricket stories, player and match analysis, records, history and free cricket quizzes on The Cricket Lens.';
export const metadata:Metadata={title:{absolute:title},description,alternates:{canonical:absoluteUrl('/')},openGraph:{title,description,url:SITE_URL,type:'website',siteName:'The Cricket Lens'},twitter:{card:'summary',title,description}};
export default async function Page({searchParams}:{searchParams:Promise<{category?:string|string[]}>}){const {category}=await searchParams;if(typeof category==='string'&&category&&category!=='All stories')redirect('/articles/?category='+encodeURIComponent(category));const content=await publicContent('summary');const slides=await publicHomepageNews(content.articles);const structured={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':SITE_URL+'/#organization',name:'The Cricket Lens',url:SITE_URL},{'@type':'WebSite','@id':SITE_URL+'/#website',name:'The Cricket Lens',url:SITE_URL,publisher:{'@id':SITE_URL+'/#organization'}}]};return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,'\\u003c')}}/><Home articles={content.articles} categories={content.categories} news={content.news} slides={slides}/></>}
