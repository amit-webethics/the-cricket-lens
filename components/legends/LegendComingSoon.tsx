import Link from 'next/link';
import {collections} from '../../lib/legends/schema';
import type {DirectoryPlayer} from '../../lib/legends/directory';
import {DirectoryPortrait,DirectoryPhotoCredit} from './DirectoryPhoto';
export default function LegendComingSoon({player}:{player:DirectoryPlayer}){
  const collection=collections[player.collection];
  return <main id="main" className="legend-shell legend-coming-soon">
    <nav className="legend-breadcrumb" aria-label="Breadcrumb"><Link href="/legends/">Cricket Legends</Link><span>/</span><Link href={'/legends/'+player.collection+'/'}>{collection.title}</Link></nav>
    <div className="legend-coming-grid">
      {player.photo&&<div className="legend-coming-photo"><DirectoryPortrait player={player} priority/><DirectoryPhotoCredit player={player}/></div>}
      <section className="legend-coming-content">
        <p className="legend-coming-category">{player.collection==='india'?'India':player.group} · {collection.title}</p>
        <h1>{player.name}</h1>
        {player.subtitle&&<p className="legend-coming-subtitle">{player.subtitle}</p>}
        <div className="legend-coming-divider"/>
        <h2>Coming soon</h2>
        <p>We're preparing a carefully researched tribute to this cricketing great, including their story, iconic moments, career records and photographs.</p>
        <Link className="legend-back" href={'/legends/'+player.collection+'/'}>Explore more legends →</Link>
      </section>
    </div>
  </main>;
}
