import Link from 'next/link';
import {directoryFeatured} from '../../lib/legends/directory';
import {collections} from '../../lib/legends/schema';
import LegendGalleryCard from './LegendGalleryCard';
import MomentGallery from './MomentGallery';

export default function LegendHomeGallery(){
  return <section className="lens-section legend-shell legend-home-gallery" aria-labelledby="home-legends-title">
    <div className="legend-gallery-heading"><div><h2 id="home-legends-title">Cricket Legends</h2><p>Celebrating the people who gave cricket their heart and soul.</p></div><Link href="/legends/" className="legend-view-more">Explore all <span aria-hidden="true">→</span></Link></div>
    <div className="legend-home-collections">{(['india','world'] as const).map(collection=><section className="legend-home-collection" key={collection} aria-label={collections[collection].title}>
      <div className="legend-home-collection-title"><h3>{collections[collection].title}</h3><Link href={'/legends/'+collection+'/'} className="legend-view-more">View more <span aria-hidden="true">→</span></Link></div>
      <div className="legend-home-portraits">{directoryFeatured(collection).slice(0,3).map(player=><LegendGalleryCard player={player} key={player.slug}/>)}</div>
    </section>)}</div>
    <MomentGallery compact/>
  </section>;
}
