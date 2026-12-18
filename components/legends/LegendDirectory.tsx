'use client';
import Link from 'next/link';
import {useState} from 'react';
import {collections,type Collection} from '../../lib/legends/schema';
import {directoryFeatured,directoryGroups,directoryPath,allDirectoryPlayers,type DirectoryGroup} from '../../lib/legends/directory';
import LegendGalleryCard from './LegendGalleryCard';
import MomentGallery from './MomentGallery';

const collectionKeys=['india','world'] as const;
const initialGroupSize=4;
function CollectionNav({collection}:{collection?:Collection}){
  return <nav aria-label="Legends collections" className="legend-collections"><Link href="/legends/" aria-current={!collection?'page':undefined}>All legends</Link>{collectionKeys.map(key=><Link key={key} href={'/legends/'+key+'/'} aria-current={collection===key?'page':undefined}>{collections[key].title}</Link>)}<Link href="/legends/moments/" prefetch={false}>Iconic Moments</Link></nav>;
}
function Gallery({collection,overview=false}:{collection:Collection;overview?:boolean}){
  const players=directoryFeatured(collection);
  return <section className="legend-gallery-section" aria-label={collections[collection].title}>
    <div className="legend-gallery-heading">
      <div><h2>{overview?collections[collection].title:'Featured legends'}</h2>{overview&&<p>{collections[collection].intro}</p>}</div>
      <Link className="legend-view-more" href={overview?'/legends/'+collection+'/':'#legend-directory'}>{overview?'View more':'View more players'} <span aria-hidden="true">→</span></Link>
    </div>
    <div className="legend-featured-grid">{players.map((player,i)=><LegendGalleryCard key={player.slug} player={player} priority={i<3&&(!overview||collection==='india')}/>)}</div>
  </section>;
}
function GroupList({group,expanded,onToggle,query}:{group:DirectoryGroup;expanded:boolean;onToggle:()=>void;query:string}){
  const players=group.players.filter(p=>p.name.toLowerCase().includes(query.toLowerCase()));
  if(!players.length)return null;
  const showAll=expanded||!!query;
  return <section id={'group-'+group.slug} className="legend-directory-group">
    <div className="legend-group-header"><h3>{group.name}</h3><span>{players.length} {players.length===1?'player':'players'}</span></div>
    <ul>{players.slice(0,showAll?undefined:initialGroupSize).map(player=><li key={player.slug}><Link href={directoryPath(player)} prefetch={false}>{player.name}<span aria-hidden="true">→</span></Link></li>)}</ul>
    {!query&&players.length>initialGroupSize&&<button type="button" className="legend-group-more" aria-expanded={expanded} onClick={onToggle}>{expanded?'View less':'View more ('+(players.length-initialGroupSize)+')'} <span aria-hidden="true">{expanded?'−':'+'}</span></button>}
  </section>;
}
function PlayerDirectory({collection}:{collection:Collection}){
  const groups=directoryGroups[collection];
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState('all');
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const visibleGroups=groups.filter(group=>(selected==='all'||group.slug===selected)&&group.players.some(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())));
  const total=visibleGroups.reduce((n,group)=>n+group.players.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())).length,0);
  return <section id="legend-directory" className="legend-directory-section">
    <div className="legend-gallery-heading"><div><h2>Explore by {collection==='india'?'era':'country'}</h2><p>{collection==='india'?'Discover the players who shaped Indian cricket across generations.':'Discover the legends of each cricketing nation and team.'}</p></div></div>
    <div className="legend-directory-toolbar">
      <label>Find a player<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by name"/></label>
      <label>{collection==='india'?'Era':'Country / team'}<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="all">All {collection==='india'?'eras':'countries'}</option>{groups.map(group=><option key={group.slug} value={group.slug}>{group.name}</option>)}</select></label>
    </div>
    <div className="legend-group-nav" aria-label={collection==='india'?'Filter by era':'Filter by country'}><button type="button" aria-pressed={selected==='all'} onClick={()=>setSelected('all')}>All</button>{groups.map(group=><button type="button" aria-pressed={selected===group.slug} key={group.slug} onClick={()=>setSelected(group.slug)}>{collection==='india'?group.name.split(' · ')[0]:group.name}</button>)}</div>
    <p className="legend-directory-count" aria-live="polite">{total} {total===1?'player':'players'}</p>
    {visibleGroups.length?<div className="legend-group-grid">{visibleGroups.map(group=><GroupList key={group.slug} group={group} expanded={!!expanded[group.slug]} onToggle={()=>setExpanded(previous=>({...previous,[group.slug]:!previous[group.slug]}))} query={query.trim()}/>)}</div>:<p className="legend-empty">No players match your search.</p>}
  </section>;
}
export default function LegendDirectory({collection}:{collection?:Collection}){
  const total=collection?directoryGroups[collection].reduce((n,g)=>n+g.players.length,0):allDirectoryPlayers.length;
  return <main id="main" className="legend-shell legend-directory">
    <header className="legend-index-hero legend-directory-hero">
      <h1>{collection?collections[collection].title:'Cricket Legends'}</h1>
      <p>{collection?collections[collection].intro:'Celebrating the extraordinary people who gave cricket their heart and soul.'}</p>
      <span className="legend-directory-hero-count">{total} players · Stories in preparation</span>
    </header>
    <CollectionNav collection={collection}/>
    {collection?<><Gallery collection={collection}/><PlayerDirectory collection={collection}/></>:<>{collectionKeys.map(key=><Gallery key={key} collection={key} overview/>)}<MomentGallery/></>}
  </main>;
}
