'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowRight,CalendarDays,ChevronRight,ChartNoAxesCombined,Trophy,UserRound,Brain,ShieldCheck,Clock} from 'lucide-react';
import Leaderboard from './Leaderboard';
type Topic={slug:string;title:string;topic:string};
function topicIcon(slug:string){return slug==='daily'||slug==='weekly'?CalendarDays:slug==='world-cup-history'?Trophy:slug==='player-careers'?UserRound:slug==='world-cup-2023-records'?ChartNoAxesCombined:Brain}
export default function LeaderboardHub({quizzes,initialSlug='daily'}:{quizzes:Topic[];initialSlug?:string}){
 const [slug,setSlug]=useState(initialSlug);
 const topics=[{slug:'daily',title:'Daily Cricket Challenge',topic:'Daily rankings · IST'},{slug:'weekly',title:'Weekly Cricket Challenge',topic:'Monday–Sunday · IST'},...quizzes];
 const active=topics.find(q=>q.slug===slug)||topics[0];
 return <div className="lens-rank-layout">
  <aside className="lens-rank-sidebar">
   <section className="lens-rank-picker" aria-labelledby="rank-picker-title"><h2 id="rank-picker-title">Choose a leaderboard</h2><p>Daily, weekly or topic rankings.</p><div className="lens-rank-options">{topics.map(q=>{const Icon=topicIcon(q.slug);return <button key={q.slug} type="button" aria-pressed={slug===q.slug} onClick={()=>setSlug(q.slug)}><span className="lens-rank-option-icon"><Icon size={20} aria-hidden="true"/></span><span className="lens-rank-option-text"><strong>{q.title}</strong><small>{q.slug==='daily'||q.slug==='weekly'?q.topic:'All-time rankings'}</small></span><ChevronRight size={16} aria-hidden="true"/></button>})}</div></section>
   <section className="lens-rank-rules" aria-labelledby="rank-rules-title"><h2 id="rank-rules-title">How rankings work</h2><p><Trophy size={18} aria-hidden="true"/><span>Highest score first. Ties are ordered by fastest time, then earliest completion.</span></p><p><Clock size={18} aria-hidden="true"/><span>Daily rankings reset at midnight IST. Weekly points add up from Monday through Sunday. Topic rankings are all-time.</span></p><p><ShieldCheck size={18} aria-hidden="true"/><span>Only display names and scores are public. Email ownership is not verified; rankings are for fun.</span></p></section>
  </aside>
  <div className="lens-rank-main">
   <Leaderboard key={active.slug} slug={active.slug} expanded title={active.title}/>
   <section className="lens-rank-invite"><div><span className="lens-kicker">JOIN THE CHALLENGE</span><h2>Ready to take your place?</h2><p>Play this quiz and compare your score with other cricket fans.</p></div><Link className="lens-primary" href={'/quizzes/'+(active.slug==='weekly'?'daily':active.slug)+'/'}>{active.slug==='daily'||active.slug==='weekly'?'Play today’s challenge':'Play this quiz'} <ArrowRight size={16}/></Link></section>
  </div>
 </div>
}
