import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {absoluteUrl} from '../../../../lib/seo';
import {collectionSchema,legendPath} from '../../../../lib/legends/schema';
import {publicLegend} from '../../../../lib/legends/public';
import LegendProfile from '../../../../components/legends/LegendProfile';
async function getProfile(params:Promise<{collection:string;slug:string}>){
  const {collection,slug}=await params;const parsed=collectionSchema.safeParse(collection);
  return parsed.success&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)?publicLegend(parsed.data,slug):null;
}
export async function generateMetadata({params}:{params:Promise<{collection:string;slug:string}>}):Promise<Metadata>{
  const profile=await getProfile(params);if(!profile)return {title:'Legend not found',robots:{index:false}};
  const title=profile.seoTitle||profile.title;const description=profile.seoDescription||profile.introduction.slice(0,180);
  const image=profile.cover||profile.portrait;
  return {title,description,alternates:{canonical:absoluteUrl(legendPath(profile))},openGraph:{title,description,type:'article',url:absoluteUrl(legendPath(profile)),...(image?{images:[{url:new URL(image.url,absoluteUrl('/')).toString(),alt:image.alt}]}:{})}};
}
export default async function ProfilePage({params}:{params:Promise<{collection:string;slug:string}>}){
  const profile=await getProfile(params);if(!profile)notFound();
  const jsonLd={'@context':'https://schema.org','@type':'Article',headline:profile.title,description:profile.introduction,mainEntityOfPage:absoluteUrl(legendPath(profile)),datePublished:profile.publishedAt,dateModified:profile.updatedAt,about:{'@type':'Person',name:profile.name,nationality:profile.country},publisher:{'@type':'Organization',name:'The Cricket Lens'}};
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,'\\u003c')}}/><LegendProfile profile={profile}/></>;
}
