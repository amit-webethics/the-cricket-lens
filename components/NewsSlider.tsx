'use client';
import {useEffect,useState} from 'react';
import {Pause,Play,ArrowRight,ChevronLeft,ChevronRight} from 'lucide-react';
import type {HeadlineSlide} from '../lib/cms/homepage-slides';
import {cardImageUrl} from '../lib/card-image';
import Art from './Art';
import Link from 'next/link';
import GettyEmbed from './GettyEmbed';
import {parseGettyEmbed} from '../lib/cms/getty-embed';

export default function NewsSlider({slides}:{slides:HeadlineSlide[]}){
 const [index,setIndex]=useState(0);const [playing,setPlaying]=useState(false);const [hover,setHover]=useState(false);
 useEffect(()=>{const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');if(!reduced.matches)setPlaying(true);const change=()=>{if(reduced.matches)setPlaying(false)};reduced.addEventListener('change',change);return()=>reduced.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!playing||hover||slides.length<2)return;const timer=window.setTimeout(()=>setIndex(i=>(i+1)%slides.length),7000);return()=>window.clearTimeout(timer)},[playing,hover,slides.length,index]);
 const slide=slides[index%Math.max(1,slides.length)];
 const move=(direction:number)=>setIndex(i=>(i+direction+slides.length)%slides.length);
 if(!slide)return <section className="lens-banner"><span className="lens-kicker">The Cricket Lens</span><h1>Cricket stories, analysis and quizzes</h1><p>Read the latest published cricket coverage and test your knowledge.</p><div className="lens-actions"><Link className="lens-primary" href="/articles/">Latest cricket stories</Link><Link className="lens-secondary" href="/quizzes/">Play cricket quiz</Link></div></section>;
 return <section className="lens-banner lens-article-banner" aria-roledescription="carousel" aria-label="Featured cricket articles" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}>
 <div className="lens-banner-top"><h1>From The Cricket Lens</h1>{slides.length>1&&<button type="button" style={{display:'inline-grid',placeItems:'center',width:32,height:32,border:0,background:'transparent',color:'inherit'}} onClick={()=>setPlaying(v=>!v)} aria-label={playing?'Pause article rotation':'Play article rotation'} title={playing?'Pause rotation':'Play rotation'}>{playing?<Pause size={15}/>:<Play size={15}/>}</button>}</div>
 <div className="lens-slide lens-article-slide" aria-live={playing?'off':'polite'} onFocus={e=>{if(!(e.target instanceof HTMLElement)||!e.target.closest('.lens-slide-arrow'))setPlaying(false)}}>
 {parseGettyEmbed(slide.gettyEmbed)?<div className="lens-getty-card"><GettyEmbed key={slide.id} code={slide.gettyEmbed} title={slide.title} compact eager/></div>:<Link className="lens-slide-image" href={slide.url} aria-label={slide.title}>{slide.imageUrl?<img key={slide.id} src={cardImageUrl(slide.imageUrl,960)} srcSet={/^\/api\/media\/[0-9a-f-]+\/?$/i.test(slide.imageUrl)?cardImageUrl(slide.imageUrl,480)+' 480w, '+cardImageUrl(slide.imageUrl,640)+' 640w, '+cardImageUrl(slide.imageUrl,960)+' 960w':undefined} sizes="(max-width: 700px) 100vw, 55vw" width={960} height={540} alt={slide.imageAlt} loading="eager" decoding="async"/>:<Art kind={slide.art}/>}</Link>}
 <div className="lens-slide-copy"><span className="lens-kicker">{slide.category}{slide.published?' · '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(new Date(slide.published)):''}{slide.minutes>0?' · '+slide.minutes+' min read':''}</span><h2><Link href={slide.url}>{slide.title}</Link></h2>{slide.description&&<p className="lens-slide-summary">{slide.description}</p>}<div className="lens-actions"><Link className="lens-primary" href={slide.url}>Read full article <ArrowRight size={16}/></Link><Link className="lens-secondary" href="/articles/">All stories</Link></div></div>
 {slides.length>1&&<><button type="button" className="lens-slide-arrow lens-slide-prev" aria-label="Previous article" onClick={()=>move(-1)}><ChevronLeft size={26} aria-hidden="true"/></button><button type="button" className="lens-slide-arrow lens-slide-next" aria-label="Next article" onClick={()=>move(1)}><ChevronRight size={26} aria-hidden="true"/></button></>}
 </div>
 </section>
}
