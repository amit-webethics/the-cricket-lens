import type {Metadata} from 'next';
import {absoluteUrl} from '../../lib/seo';
import {publicLegends} from '../../lib/legends/public';
import LegendIndex from '../../components/legends/LegendIndex';
export async function generateMetadata():Promise<Metadata>{
  const items=await publicLegends();
  return {title:'Cricket Legends',description:'Discover the stories, records and enduring legacies of cricket legends from India and around the world.',alternates:{canonical:absoluteUrl('/legends/')},...(!items.length?{robots:{index:false,follow:true}}:{})};
}
export default async function Legends(){return <LegendIndex items={await publicLegends()}/>;}
