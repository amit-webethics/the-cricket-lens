import Link from 'next/link';
import {featuredMoments,momentPath,type CricketMoment} from '../../lib/legends/moments';
import {MomentVisual,MomentCredit} from './MomentVisual';

export function MomentCard({moment}:{moment:CricketMoment}){
  return <article className="legend-moment-card">
    <Link href={momentPath(moment)} prefetch={false} className="legend-moment-link">
      <MomentVisual moment={moment}/>
      <div className="legend-moment-copy"><h3>{moment.title}</h3><p>{moment.subject} · {moment.year}</p></div>
    </Link>
    <MomentCredit moment={moment}/>
  </article>;
}
export default function MomentGallery({compact=false}:{compact?:boolean}){
  return <section className={'legend-gallery-section legend-moments-section'+(compact?' legend-moments-compact':'')} aria-label="Iconic Moments">
    <div className="legend-gallery-heading"><div><h2>Iconic Moments</h2><p>Historic matches and extraordinary performances that made us fall in love with cricket.</p></div><Link className="legend-view-more" href="/legends/moments/" prefetch={false}>View more <span aria-hidden="true">→</span></Link></div>
    <div className="legend-moments-grid">{featuredMoments.slice(0,compact?2:4).map(moment=><MomentCard key={moment.slug} moment={moment}/>)}</div>
  </section>;
}
