import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {absoluteUrl} from '../../../lib/seo';
import {collectionSchema,collections} from '../../../lib/legends/schema';
import LegendDirectory from '../../../components/legends/LegendDirectory';

export function generateStaticParams(){return Object.keys(collections).map(collection=>({collection}));}
export async function generateMetadata({params}:{params:Promise<{collection:string}>}):Promise<Metadata>{
  const parsed=collectionSchema.safeParse((await params).collection);if(!parsed.success)return {robots:{index:false}};
  const key=parsed.data;const {title,intro}=collections[key];
  return {title,description:intro,alternates:{canonical:absoluteUrl('/legends/'+key+'/')}};
}
export default async function CollectionPage({params}:{params:Promise<{collection:string}>}){
  const parsed=collectionSchema.safeParse((await params).collection);if(!parsed.success)notFound();
  return <LegendDirectory collection={parsed.data}/>;
}
