'use client';
import Link from 'next/link';
import {useMemo,useState} from 'react';
import {collections,eras,legendPath,type Collection,type LegendSummary} from '../../lib/legends/schema';
import LegendImage from './LegendImage';

export default function LegendIndex({items,collection}:{items:LegendSummary[];collection?:Collection}){
  const [era,setEra]=useState('all');
  const [query,setQuery]=useState('');
  const [country,setCountry]=useState('all');
  const [gender,setGender]=useState('all');
  const countries=Array.from(new Set(items.map(item=>item.country))).sort();
  const visible=useMemo(()=>items.filter(item=>(era==='all'||item.era===era)&&(country==='all'||item.country===country)&&(gender==='all'||item.gender===gender)&&(!query||[item.name,item.country,item.role,item.subtitle].join(' ').toLowerCase().includes(query.trim().toLowerCase()))),[items,era,country,gender,query]);
  return <main id="main" className="legend-shell">
    <header className="legend-index-hero">
      <p className="legend-kicker">THE CRICKET LENS</p>
      <h1>{collection?collections[collection].title:'Cricket Legends'}</h1>
      <p>{collection?collections[collection].intro:'Explore the lives, unforgettable moments and enduring contributions of the people who made cricket what it is today.'}</p>
    </header>
    <nav aria-label="Legends collections" className="legend-collections">
      <Link href="/legends/" aria-current={!collection?'page':undefined}>All legends</Link>
      {(Object.keys(collections) as Collection[]).map(key=><Link key={key} href={'/legends/'+key+'/'} aria-current={collection===key?'page':undefined}>{collections[key].title}</Link>)}
    </nav>
    {items.length>0?<><div className="legend-filters">
      <label>Search legends<input placeholder="Player name" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label>Era<select value={era} onChange={e=>setEra(e.target.value)}><option value="all">All eras</option>{eras.map(e=><option key={e}>{e}</option>)}</select></label>
      {countries.length>1&&<label>Country<select value={country} onChange={e=>setCountry(e.target.value)}><option value="all">All countries</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>}
      <label>Players<select value={gender} onChange={e=>setGender(e.target.value)}><option value="all">All players</option><option value="men">Men</option><option value="women">Women</option><option value="other">Other</option></select></label>
    </div>
    <p className="legend-count" aria-live="polite">{visible.length} {visible.length===1?'story':'stories'}</p>
    <div className="legend-card-grid">{visible.map(item=><Link href={legendPath(item)} key={item.collection+'/'+item.slug} className="legend-card">
      {item.portrait||item.cover?<LegendImage image={item.portrait||item.cover!} thumbnail/>:<div className="legend-card-type" aria-hidden="true">{item.name.split(' ').slice(0,2).map(s=>s[0]).join('')}</div>}
      <div className="legend-card-copy"><span>{item.country} · {item.era}</span><h2>{item.name}</h2><p>{item.subtitle||item.role}</p><strong>Explore the story →</strong></div>
    </Link>)}</div>
    {visible.length===0&&<p className="legend-empty">No legends match these filters.</p>}</>:<p className="legend-empty">We’re preparing the first carefully researched stories for this collection.</p>}
  </main>;
}
