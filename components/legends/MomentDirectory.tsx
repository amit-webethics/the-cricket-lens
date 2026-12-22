'use client';
import Link from 'next/link';
import {useState} from 'react';
import {iconicMoments,type CricketMoment,type MomentKind} from '../../lib/legends/moments';
import {MomentCard} from './MomentGallery';

export default function MomentDirectory({catalogue=iconicMoments}:{catalogue?:CricketMoment[]}){
  const [kind,setKind]=useState<'all'|MomentKind>('all');
  const [team,setTeam]=useState('all');
  const momentTeams=[...new Set(catalogue.flatMap(m=>m.teams))].sort();
  const moments=catalogue.filter(moment=>(kind==='all'||moment.kind===kind)&&(team==='all'||moment.teams.includes(team)));
  return <main id="main" className="legend-shell legend-directory">
    <header className="legend-index-hero legend-directory-hero"><h1>Iconic Moments</h1><p>Relive the matches, innings and deliveries that changed cricket forever.</p></header>
    <nav aria-label="Legends collections" className="legend-collections"><Link href="/legends/">All legends</Link><Link href="/legends/india/">Gems of Indian Cricket</Link><Link href="/legends/world/">Gems of World Cricket</Link><Link href="/legends/moments/" aria-current="page">Iconic Moments</Link></nav>
    <section className="legend-gallery-section">
      <div className="legend-gallery-heading"><div><h2>Explore cricket history</h2><p>Discover the moments in our collection.</p></div></div>
      <div className="legend-directory-toolbar">
        <label>Type<select value={kind} onChange={e=>setKind(e.target.value as 'all'|MomentKind)}><option value="all">All moments</option><option>Historic match</option><option>Individual brilliance</option></select></label>
        <label>Country / team<select value={team} onChange={e=>setTeam(e.target.value)}><option value="all">All teams</option>{momentTeams.map(t=><option key={t}>{t}</option>)}</select></label>
      </div>
      <p className="legend-directory-count" aria-live="polite">{moments.length} {moments.length===1?'moment':'moments'}</p>
      {moments.length?<div className="legend-moments-grid">{moments.map(moment=><MomentCard key={moment.slug} moment={moment}/>)}</div>:<p className="legend-empty">No moments match these filters.</p>}
    </section>
  </main>;
}
