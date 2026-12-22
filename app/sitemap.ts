import type {MetadataRoute} from 'next';
import {publicContent} from '../lib/cms/public';
import {quizPath} from '../lib/quizzes';
import {publicQuizzes} from '../lib/quiz-catalog';

import {absoluteUrl} from '../lib/seo';
import {publicLegends} from '../lib/legends/public';
import {legendPath} from '../lib/legends/schema';
import {publicMomentSummaries} from '../lib/legends/moment-public';
import {momentPath} from '../lib/legends/moments';
import {legendsProfilesLive} from '../lib/legends/release';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const staticRoutes=['/','/about/','/contact/','/privacy/','/terms/','/editorial/','/corrections/','/ipl/','/records/','/legends/','/legends/india/','/legends/world/','/legends/moments/','/articles/','/news/','/quizzes/','/quizzes/daily/','/quizzes/leaderboard/','/quizzes/quick-play/'];
 const result:MetadataRoute.Sitemap=staticRoutes.map(path=>({url:absoluteUrl(path),changeFrequency:path==='/'?'daily':'monthly',priority:path==='/'?1:0.6}));
 try{for(const q of await publicQuizzes())result.push({url:absoluteUrl(quizPath(q.slug)),changeFrequency:'monthly',priority:0.7});}catch{}
 try{const {articles,news}=await publicContent('summary');for(const a of articles){if(a.slug&&!a.label)result.push({url:absoluteUrl('/articles/'+a.slug+'/'),lastModified:a.updatedAt||a.publishedAt||undefined,changeFrequency:'weekly',priority:0.8});}for(const n of news){if(n.slug)result.push({url:absoluteUrl('/news/'+n.slug+'/'),lastModified:n.updatedAt||n.publishedAt||undefined,changeFrequency:'daily',priority:0.8});}}catch{}
 if(legendsProfilesLive)try{for(const item of await publicLegends())result.push({url:absoluteUrl(legendPath(item)),lastModified:item.updatedAt,changeFrequency:'monthly',priority:0.8});}catch{}
 if(legendsProfilesLive)try{for(const item of await publicMomentSummaries())result.push({url:absoluteUrl(momentPath(item)),lastModified:item.updatedAt,changeFrequency:'monthly',priority:0.8});}catch{}
 return result;
}
