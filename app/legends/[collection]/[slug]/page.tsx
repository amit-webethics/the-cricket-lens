import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {absoluteUrl} from '../../../../lib/seo';
import {collectionSchema,legendPath} from '../../../../lib/legends/schema';
import {publicLegend} from '../../../../lib/legends/public';
import {allDirectoryPlayers,findDirectoryPlayer,directoryPath} from '../../../../lib/legends/directory';
import {legendsProfilesLive} from '../../../../lib/legends/release';
import LegendProfile from '../../../../components/legends/LegendProfile';
import LegendComingSoon from '../../../../components/legends/LegendComingSoon';

// CMS publication is evaluated at request time, not as a static fallback page.
export const dynamic='force-dynamic';

// Pre-render placeholders only for offline review. Deployed player routes resolve at request time.
export function generateStaticParams({params}:{params:{collection:string}}){
  if(process.env.NEXT_STATIC_REVIEW!=='1') return [];
  return allDirectoryPlayers.filter(player=>player.collection===params.collection).map(({slug})=>({slug}));
}
async function getProfile(params:Promise<{collection:string;slug:string}>){
  const {collection,slug}=await params;const parsed=collectionSchema.safeParse(collection);
  if(!parsed.success||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return {profile:null,player:undefined};
  const player=findDirectoryPlayer(parsed.data,slug);
  const profile=legendsProfilesLive?await publicLegend(parsed.data,slug):null;
  return {profile,player};
}
export async function generateMetadata({params}:{params:Promise<{collection:string;slug:string}>}):Promise<Metadata>{
  const {profile,player}=await getProfile(params);
  if(!profile)return player?{title:player.name+' — Coming soon',description:'A Cricket Lens tribute to '+player.name+' is in preparation.',alternates:{canonical:absoluteUrl(directoryPath(player))},robots:{index:false,follow:true}}:{title:'Legend not found',robots:{index:false}};
  const title=profile.seoTitle||profile.title;const description=profile.seoDescription||profile.introduction.slice(0,180);
  const image=profile.cover||profile.portrait;
  return {title,description,alternates:{canonical:absoluteUrl(legendPath(profile))},openGraph:{title,description,type:'article',url:absoluteUrl(legendPath(profile)),...(image?{images:[{url:new URL(image.url,absoluteUrl('/')).toString(),alt:image.alt}]}:{})}};
}
export default async function ProfilePage({params}:{params:Promise<{collection:string;slug:string}>}){
  const {profile,player}=await getProfile(params);
  if(!profile){if(player)return <LegendComingSoon player={player}/>;notFound();}
  const jsonLd={'@context':'https://schema.org','@type':'Article',headline:profile.title,description:profile.introduction,mainEntityOfPage:absoluteUrl(legendPath(profile)),datePublished:profile.publishedAt,dateModified:profile.updatedAt,about:{'@type':'Person',name:profile.name,nationality:profile.country},publisher:{'@type':'Organization',name:'The Cricket Lens'}};
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,'\\u003c')}}/><LegendProfile profile={profile}/></>;
}
