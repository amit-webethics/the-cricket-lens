'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Pause,Play,ArrowUpRight} from 'lucide-react';
import type {HeadlineSlide} from '../lib/cms/homepage-news';
import Link from 'next/link';

export default function NewsSlider({slides}:{slides:HeadlineSlide[]}){
 const [index,setIndex]=useState(0);const [playing,setPlaying]=useState(false);const [hover,setHover]=useState(false);
 useEffect(()=>{const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');if(!reduced.matches)setPlaying(true);const change=()=>{if(reduced.matches)setPlaying(false)};reduced.addEventListener('change',change);return()=>reduced.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!playing||hover||slides.length<2)return;const timer=window.setInterval(()=>setIndex(i=>(i+1)%slides.length),7000);return()=>window.clearInterval(timer)},[playing,hover,slides.length]);
 const slide=slides[index%Math.max(1,slides.length)];const move=(delta:number)=>{setPlaying(false);setIndex(i=>(i+delta+slides.length)%slides.length)};
 if(!slide)return <section className="lens-banner"><span className="lens-kicker">The Cricket Lens</span><h1>Cricket stories, analysis and quizzes</h1><p>Read the latest published cricket coverage and test your knowledge.</p><div className="lens-actions"><Link className="lens-primary" href="/news/">Latest cricket news</Link><Link className="lens-secondary" href="/quizzes/">Play cricket quiz</Link></div></section>;
 return <section className="lens-banner" aria-roledescription="carousel" aria-label="Latest cricket headlines" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setPlaying(false)}>
 <div className="lens-banner-top"><h1>Latest cricket headlines</h1><span>{index%slides.length+1} / {slides.length}</span></div>
 <div className="lens-slide" aria-live={playing?'off':'polite'}><span className="lens-kicker">{slide.source}{slide.published?' · '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(new Date(slide.published)):''}</span><h2><a href={slide.url} target="_blank" rel="noopener noreferrer">{slide.title}</a></h2><div className="lens-actions"><a className="lens-primary" href={slide.url} target="_blank" rel="noopener noreferrer">Read at {slide.source} <ArrowUpRight size={16}/></a><Link className="lens-secondary" href="/quizzes/">Play cricket quiz</Link></div></div>
 {slides.length>1&&<div className="lens-slider-controls"><button type="button" onClick={()=>move(-1)} aria-label="Previous headline"><ChevronLeft/></button>{slides.map((s,i)=><button key={s.id} type="button" className="lens-slider-dot" aria-label={'Show headline '+(i+1)} aria-current={i===index%slides.length?'true':undefined} onClick={()=>{setPlaying(false);setIndex(i)}}>{i+1}</button>)}<button type="button" onClick={()=>move(1)} aria-label="Next headline"><ChevronRight/></button><button type="button" onClick={()=>setPlaying(v=>!v)} aria-label={playing?'Pause headline rotation':'Play headline rotation'}>{playing?<Pause size={18}/>:<Play size={18}/>}</button></div>}
 </section>
}
