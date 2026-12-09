'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Pause,Play,ArrowRight} from 'lucide-react';
import type {HeadlineSlide} from '../lib/cms/homepage-slides';
import {cardImageUrl} from '../lib/card-image';
import Art from './Art';
import Link from 'next/link';

export default function NewsSlider({slides}:{slides:HeadlineSlide[]}){
 const [index,setIndex]=useState(0);const [playing,setPlaying]=useState(false);const [hover,setHover]=useState(false);
 useEffect(()=>{const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');if(!reduced.matches)setPlaying(true);const change=()=>{if(reduced.matches)setPlaying(false)};reduced.addEventListener('change',change);return()=>reduced.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!playing||hover||slides.length<2)return;const timer=window.setInterval(()=>setIndex(i=>(i+1)%slides.length),7000);return()=>window.clearInterval(timer)},[playing,hover,slides.length]);
 const slide=slides[index%Math.max(1,slides.length)];const move=(delta:number)=>{setPlaying(false);setIndex(i=>(i+delta+slides.length)%slides.length)};
 if(!slide)return <section className="lens-banner"><span className="lens-kicker">The Cricket Lens</span><h1>Cricket stories, analysis and quizzes</h1><p>Read the latest published cricket coverage and test your knowledge.</p><div className="lens-actions"><Link className="lens-primary" href="/articles/">Latest cricket stories</Link><Link className="lens-secondary" href="/quizzes/">Play cricket quiz</Link></div></section>;
 return <section className="lens-banner lens-article-banner" aria-roledescription="carousel" aria-label="Featured cricket articles" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setPlaying(false)}>
 <div className="lens-banner-top"><h1>From The Cricket Lens</h1><span>{index%slides.length+1} / {slides.length}</span></div>
 <div className="lens-slide lens-article-slide" aria-live={playing?'off':'polite'}>
 <Link className="lens-slide-image" href={slide.url} aria-label={slide.title}>{slide.imageUrl?<img key={slide.id} src={cardImageUrl(slide.imageUrl,960)} srcSet={/^\/api\/media\/[0-9a-f-]+\/?$/i.test(slide.imageUrl)?cardImageUrl(slide.imageUrl,480)+' 480w, '+cardImageUrl(slide.imageUrl,640)+' 640w, '+cardImageUrl(slide.imageUrl,960)+' 960w':undefined} sizes="(max-width: 700px) 100vw, 55vw" width={960} height={540} alt={slide.imageAlt} loading="eager" decoding="async"/>:<Art kind={slide.art}/>}</Link>
 <div className="lens-slide-copy"><span className="lens-kicker">{slide.category}{slide.published?' · '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(new Date(slide.published)):''}{slide.minutes>0?' · '+slide.minutes+' min read':''}</span><h2><Link href={slide.url}>{slide.title}</Link></h2>{slide.description&&<p className="lens-slide-summary">{slide.description}</p>}<div className="lens-actions"><Link className="lens-primary" href={slide.url}>Read full article <ArrowRight size={16}/></Link><Link className="lens-secondary" href="/articles/">All stories</Link></div></div>
 </div>
 {slides.length>1&&<div className="lens-slider-controls"><button type="button" onClick={()=>move(-1)} aria-label="Previous article"><ChevronLeft/></button>{slides.map((s,i)=><button key={s.id} type="button" className="lens-slider-dot" aria-label={'Show article '+(i+1)+': '+s.title} aria-current={i===index%slides.length?'true':undefined} onClick={()=>{setPlaying(false);setIndex(i)}}>{i+1}</button>)}<button type="button" onClick={()=>move(1)} aria-label="Next article"><ChevronRight/></button><button type="button" onClick={()=>setPlaying(v=>!v)} aria-label={playing?'Pause article rotation':'Play article rotation'}>{playing?<Pause size={18}/>:<Play size={18}/>}</button></div>}
 </section>
}
