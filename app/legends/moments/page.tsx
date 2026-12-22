import type {Metadata} from 'next';
import {absoluteUrl} from '../../../lib/seo';
import MomentDirectory from '../../../components/legends/MomentDirectory';
export const metadata:Metadata={title:'Iconic Moments in Cricket',description:'Historic cricket matches, unforgettable innings and great sporting moments from India and around the world.',alternates:{canonical:absoluteUrl('/legends/moments/')}};
import {publicMomentSummaries} from '../../../lib/legends/moment-public';
import {iconicMoments,type CricketMoment} from '../../../lib/legends/moments';
export const dynamic='force-dynamic';
export default async function IconicMomentsPage(){
 const summaries=await publicMomentSummaries();
 const published=new Map(summaries.map(item=>[item.slug,item]));
 const catalogue:CricketMoment[]=iconicMoments.map(item=>{const live=published.get(item.slug);return live?{...item,...live}:item;});
 const existing=new Set(catalogue.map(item=>item.slug));for(const item of summaries)if(!existing.has(item.slug))catalogue.push({...item,source:''});
 return <MomentDirectory catalogue={catalogue}/>;
}
