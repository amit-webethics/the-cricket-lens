import Link from 'next/link';
import {ArrowRight,BookOpen,ChartNoAxesCombined} from 'lucide-react';
import type {PublicArticle} from '../lib/cms/public';
import {indexArticleGroups} from '../lib/cms/article-groups';
import FeaturedScore from './FeaturedScore';
import StoryCard,{StoryDate} from './StoryCard';
import {QuizCards,DailyHighlight} from './QuizCards';
function SectionHeading({id,title,href,label}:{id:string;title:string;href:string;label:string}){return <div className="lens-section-heading"><h2 id={id}>{title}</h2><Link className="lens-link" href={href}>{label} <ArrowRight size={16}/></Link></div>}
export default function Home({articles,categories,news=[],sample=false}:{articles:PublicArticle[];categories:string[];news?:any[];sample?:boolean}){
 const published=articles.filter(a=>!a.label);
 const groups=indexArticleGroups(published);
 const ordered=[...groups.topLevel].sort((a,b)=>Date.parse(b.publishedAt||b.createdAt||'1970-01-01')-Date.parse(a.publishedAt||a.createdAt||'1970-01-01'));
 const editorial=ordered.filter(a=>a.featured);
 const featured=(editorial.length?editorial:ordered).slice(0,3);
 const featuredSlugs=new Set(featured.map(a=>a.slug));
 const latest=ordered.filter(a=>!featuredSlugs.has(a.slug)).slice(0,4);
 const populated=categories.filter(c=>published.some(a=>a.category===c));
 return <main id="main" className="lens-home">
 <section className="lens-hero"><div><span className="lens-kicker">The game. The stories. Our perspective.</span><h1>Cricket stories, analysis and quizzes for curious fans.</h1><p>Explore player performances, match insights, cricket features and free quizzes designed to test your knowledge of the game.</p><div className="lens-actions"><Link className="lens-primary" href="/articles/">Explore latest stories <ArrowRight size={16}/></Link><Link className="lens-secondary" href="/quizzes/">Play cricket quiz</Link></div></div><div className="lens-hero-mark" aria-hidden="true"><BookOpen size={44}/><ChartNoAxesCombined size={44}/><span>Read. Learn. Play.</span></div></section>
 {featured.length>0&&<section className="lens-section" aria-labelledby="featured-title"><SectionHeading id="featured-title" title={editorial.length?'Featured stories':'In focus'} href="/articles/" label="All stories"/><div className="lens-featured-grid">{featured.map((story,i)=><StoryCard key={story.slug} story={story} lead={i===0} childrenStories={groups.childrenFor(story)}/>)}</div></section>}
 <section className="lens-section" id="stories" aria-labelledby="latest-title"><SectionHeading id="latest-title" title="Latest stories" href="/articles/" label="View all articles"/>{latest.length?<div className="lens-story-grid">{latest.map(story=><StoryCard key={story.slug} story={story} childrenStories={groups.childrenFor(story)}/>)}</div>:<p className="lens-intro">Browse our complete story archive for cricket coverage and analysis.</p>}</section>
 <section className="lens-section" aria-labelledby="quiz-title"><SectionHeading id="quiz-title" title="Cricket Quizzes" href="/quizzes/" label="Explore all quizzes"/><p className="lens-intro">Test your cricket knowledge with free quizzes on players, teams, records, tournaments and memorable moments.</p><QuizCards/></section>
 <DailyHighlight/>
 <section className="lens-section" aria-labelledby="news-title"><SectionHeading id="news-title" title="Cricket news" href="/news/" label="View all news"/>{!sample&&<FeaturedScore/>}{news.length>0?<div className="lens-news-grid">{news.slice(0,4).map(n=><article key={n.slug} className="lens-news-card"><span className="lens-kicker">{n.series||n.category||'Cricket news'}</span><h3><Link href={'/news/'+n.slug+'/'}>{n.title}</Link></h3><p>{n.description||n.summary}</p><div className="lens-meta"><StoryDate value={n.publishedAt}/>{n.minutes>0&&<span>{n.minutes} min read</span>}</div></article>)}</div>:<p>Explore cricket stories and analysis in our article archive.</p>}</section>
 <section className="lens-section" aria-labelledby="browse-title"><h2 id="browse-title">Browse by category</h2><div className="lens-category-grid">{populated.map(category=><Link key={category} href={'/articles/?category='+encodeURIComponent(category)}>{category} <ArrowRight size={16}/></Link>)}{news.length>0&&<Link href="/news/">Cricket news <ArrowRight size={16}/></Link>}<Link href="/records/">Records & statistics <ArrowRight size={16}/></Link><Link href="/ipl/">IPL <ArrowRight size={16}/></Link><Link href="/quizzes/">Cricket quizzes <ArrowRight size={16}/></Link></div></section>
 <section className="lens-more"><h2>Explore more cricket</h2><p>Discover a new perspective, explore international records or return tomorrow for the daily challenge.</p><Link className="lens-link" href="/about/">About The Cricket Lens <ArrowRight size={16}/></Link></section>
 </main>
}
