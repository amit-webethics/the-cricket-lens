import Link from 'next/link';
import type {Moment} from '../../lib/legends/moment-schema';
import {findMoment} from '../../lib/legends/moments';
import {MomentVisual,MomentCredit} from './MomentVisual';
import LegendImage from './LegendImage';
import {Block} from './LegendProfile';

export default function MomentProfile({moment,preview=false}:{moment:Moment;preview?:boolean}){
 const catalogue=findMoment(moment.slug);
 const visual={...catalogue,slug:moment.slug,title:moment.title,year:moment.year,subject:moment.subject,venue:moment.venue,kind:moment.kind,teams:moment.teams,summary:moment.summary,stat:moment.stat||String(moment.year),statLabel:moment.statLabel||moment.kind,source:catalogue?.source||moment.sources[0]?.url||''};
 return <main id={preview?undefined:'main'} className="legend-shell legend-profile">
 {!preview&&<nav className="legend-breadcrumb" aria-label="Breadcrumb"><Link href="/legends/">Cricket Legends</Link><span> / </span><Link href="/legends/moments/">Iconic Moments</Link></nav>}
 <header className={'legend-hero'+(moment.cover?' has-cover':'')}><div className="legend-hero-copy"><p className="legend-kicker">{moment.kind} · {moment.year}</p><h1>{moment.title}</h1><p className="legend-subtitle">{moment.subtitle||moment.subject}</p><p className="legend-career">{[moment.date,moment.venue].filter(Boolean).join(' · ')}</p><p className="legend-intro">{moment.introduction}</p>{moment.stat&&<div className="legend-hero-stats"><div><strong>{moment.stat}</strong><span>{moment.statLabel}</span></div></div>}</div>
 {moment.cover?<LegendImage image={moment.cover} hero/>:<div className="legend-coming-photo"><MomentVisual moment={visual}/><MomentCredit moment={visual}/></div>}</header>
 <nav className="legend-jump" aria-label="On this moment"><a href="#the-story">The story</a>{moment.turningPoints.length>0&&<a href="#turning-points">Turning points</a>}{moment.facts.length>0&&<a href="#match-facts">Match facts</a>}</nav>
 {moment.turningPoints.length>0&&<section id="turning-points" className="legend-section"><div className="legend-section-heading"><p className="legend-kicker">TURNING POINTS</p><h2>How the moment unfolded</h2></div><div className="legend-achievements">{moment.turningPoints.map((point,i)=><article key={i}><h3>{point.label}</h3><p>{point.description}</p><a className="legend-source" href={point.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></article>)}</div></section>}
 <div className="legend-story" id="the-story">{moment.blocks.map((block,index)=><Block key={index} block={block} index={index}/>)}</div>
 {moment.facts.length>0&&<section id="match-facts" className="legend-section"><div className="legend-section-heading"><p className="legend-kicker">MATCH FACTS</p><h2>The numbers behind the story</h2></div><div className="legend-achievements">{moment.facts.map((fact,i)=><article key={i}><h3>{fact.label}</h3><p>{fact.value}</p><a className="legend-source" href={fact.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></article>)}</div></section>}
 {preview&&moment.sources.length>0&&<section className="legend-section legend-references"><h2>Research &amp; references</h2><ul>{moment.sources.map((source,i)=><li key={i}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></li>)}</ul></section>}
 {!preview&&<Link className="legend-back" href="/legends/moments/">Explore more iconic moments</Link>}
 </main>;
}
