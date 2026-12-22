import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {absoluteUrl} from '../../../../lib/seo';
import {findMoment,iconicMoments,momentPath} from '../../../../lib/legends/moments';
import {MomentVisual,MomentCredit} from '../../../../components/legends/MomentVisual';

import {publicMoment} from '../../../../lib/legends/moment-public';
import MomentProfile from '../../../../components/legends/MomentProfile';
export const dynamic='force-dynamic';
export function generateStaticParams(){return process.env.NEXT_STATIC_REVIEW==='1'?iconicMoments.map(({slug})=>({slug})):[];}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return {title:'Moment not found',robots:{index:false}};
  const published=await publicMoment(slug);
  if(published){const title=published.seoTitle||published.title,description=published.seoDescription||published.introduction.slice(0,180);return {title,description,alternates:{canonical:absoluteUrl(momentPath(published))},openGraph:{title,description,type:'article',url:absoluteUrl(momentPath(published)),...(published.cover?{images:[{url:new URL(published.cover.url,absoluteUrl('/')).toString(),alt:published.cover.alt}]}:{})}};}
  const moment=findMoment(slug);
  return moment?{title:moment.title+' — Coming soon',description:moment.summary,alternates:{canonical:absoluteUrl(momentPath(moment))},robots:{index:false,follow:true}}:{title:'Moment not found',robots:{index:false}};
}
export default async function MomentPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))notFound();
  const published=await publicMoment(slug);
  if(published){const jsonLd={'@context':'https://schema.org','@type':'Article',headline:published.title,description:published.introduction,mainEntityOfPage:absoluteUrl(momentPath(published)),datePublished:published.publishedAt,dateModified:published.updatedAt,publisher:{'@type':'Organization',name:'The Cricket Lens'}};return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,'\\u003c')}}/><MomentProfile moment={published}/></>;}
  const moment=findMoment(slug);if(!moment)notFound();
  return <main id="main" className="legend-shell">
    <nav className="legend-breadcrumb" aria-label="Breadcrumb"><Link href="/legends/">Cricket Legends</Link><span aria-hidden="true">/</span><Link href="/legends/moments/">Iconic Moments</Link><span aria-hidden="true">/</span><span>{moment.title}</span></nav>
    <div className="legend-coming-grid legend-moment-detail">
      <div className="legend-coming-photo"><MomentVisual moment={moment}/><MomentCredit moment={moment}/></div>
      <div className="legend-coming-content"><p className="legend-coming-category">{moment.kind} · {moment.year}</p><h1>{moment.title}</h1><p className="legend-coming-subtitle">{moment.subject} · {moment.venue}</p><div className="legend-coming-divider"/><p>{moment.summary}</p><div className="legend-coming-divider"/><h2>Coming soon</h2><p>Our full feature will explore the build-up, turning points, match statistics and lasting significance of this moment.</p><p className="legend-moment-reference"><a href={moment.source} target="_blank" rel="noopener noreferrer">Historical reference: ICC</a></p><Link href="/legends/moments/" className="legend-back">Explore more iconic moments</Link></div>
    </div>
  </main>;
}
