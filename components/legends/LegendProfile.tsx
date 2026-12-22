import Link from 'next/link';
import type {Legend,LegendBlock} from '../../lib/legends/schema';
import {collections} from '../../lib/legends/schema';
import LegendImage from './LegendImage';
import LegendStatistics from './LegendStatistics';

export function Block({block,index}:{block:LegendBlock;index:number}){
  const content=<div className="legend-block-copy">
    {block.date&&<p className="legend-kicker">{block.date}</p>}
    <h2>{block.heading}</h2>
    {block.type==='quote'?<blockquote>{block.body.join('\n\n')}</blockquote>:block.body.map((p,i)=><p key={i}>{p}</p>)}
    {block.sourceUrl&&<a className="legend-source" href={block.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a>}
  </div>;
  return <section id={'story-'+index} className={'legend-block legend-block-'+block.type+' legend-layout-'+(block.images.length?block.layout:'full')}>
    {content}
    {block.images.length>0&&<div className={'legend-block-photos'+(block.images.length>1?' legend-photo-grid':'')}>{block.images.map((image,i)=><LegendImage key={i} image={image}/>)}</div>}
  </section>;
}
export default function LegendProfile({profile,preview=false}:{profile:Legend;preview?:boolean}){
  const headlineStats=profile.statistics.find(s=>s.format==='Test')??profile.statistics[0];
  const highlights=headlineStats?([['Matches',headlineStats.matches],['Runs',headlineStats.runs],['Wickets',headlineStats.wickets]] as const).filter(([,value])=>value!==null):[];
  const milestones=profile.blocks.map((block,index)=>({block,index})).filter(({block})=>block.type==='milestone'||block.type==='moment');
  const galleries=profile.blocks.filter(b=>b.type==='gallery').flatMap(b=>b.images);
  return <main id={preview?undefined:'main'} className="legend-shell legend-profile">
    {!preview&&<div className="legend-breadcrumb"><Link href="/legends/">Cricket Legends</Link><span> / </span><Link href={'/legends/'+profile.collection+'/'}>{collections[profile.collection].title}</Link></div>}
    <header className={'legend-hero'+(profile.cover?' has-cover':'')}>
      <div className="legend-hero-copy"><p className="legend-kicker">{collections[profile.collection].title} · {profile.country}</p>
        <h1>{profile.name}</h1><p className="legend-subtitle">{profile.subtitle||profile.title}</p>
        <p className="legend-career">{[profile.role,profile.careerSpan].filter(Boolean).join(' · ')}</p>
        <p className="legend-intro">{profile.introduction}</p>
        {highlights.length>0&&<div className="legend-hero-stats">{highlights.map(([label,value])=><div key={label}><strong>{value?.toLocaleString('en-IN')}</strong><span>{headlineStats?.format} {label.toLowerCase()}</span></div>)}</div>}
      </div>
      {profile.cover?<LegendImage image={profile.cover} hero/>:profile.portrait?<LegendImage image={profile.portrait} hero/>:<div className="legend-type-art" aria-hidden="true"><span>{profile.name.split(' ').slice(0,2).map(s=>s[0]).join('')}</span><small>{profile.careerSpan}</small></div>}
    </header>
    <nav className="legend-jump" aria-label="On this profile"><a href="#the-story">The story</a>{milestones.length>0&&<a href="#career-journey">Career timeline</a>}{profile.statistics.length>0&&<a href="#career-statistics">Statistics</a>}{profile.achievements.length>0&&<a href="#achievements">Records & achievements</a>}{galleries.length>0&&<a href="#photo-gallery">Gallery</a>}</nav>
    {milestones.length>0&&<section id="career-journey" className="legend-section"><div className="legend-section-heading"><p className="legend-kicker">CAREER TIMELINE</p><h2>A life in cricket</h2></div>
      <div className="legend-timeline">{milestones.map(({block,index})=><a key={index} href={'#story-'+index} className="legend-timeline-card"><span>{block.date||'Milestone'}</span><strong>{block.heading}</strong><span className="legend-timeline-more">Explore the moment</span></a>)}</div>
    </section>}
    <div className="legend-story" id="the-story">{profile.blocks.map((block,index)=>block.type!=='gallery'&&<Block key={index} block={block} index={index}/>)}</div>
    <LegendStatistics statistics={profile.statistics}/>
    {profile.achievements.length>0&&<section className="legend-section" id="achievements"><div className="legend-section-heading"><p className="legend-kicker">RECORDS &amp; ACHIEVEMENTS</p><h2>Beyond the numbers</h2></div><div className="legend-achievements">{profile.achievements.map((a,i)=><article key={i}><span>{a.year}</span><h3>{a.title}</h3><p>{a.description}</p><a className="legend-source" href={a.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></article>)}</div></section>}
    {galleries.length>0&&<section className="legend-section" id="photo-gallery"><div className="legend-section-heading"><p className="legend-kicker">PHOTO GALLERY</p><h2>A life through photographs</h2></div>{profile.blocks.map((block,index)=>block.type==='gallery'&&<Block key={index} block={block} index={index}/>)}</section>}
    {preview&&profile.sources.length>0&&<section className="legend-section legend-references"><h2>Research &amp; references</h2><ul>{profile.sources.map((source,i)=><li key={i}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></li>)}</ul></section>}
    {!preview&&<Link className="legend-back" href={'/legends/'+profile.collection+'/'}>Explore more {collections[profile.collection].title}</Link>}
  </main>;
}
