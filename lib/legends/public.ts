import {unstable_cache} from 'next/cache';
import {cache} from 'react';
import {connection} from 'next/server';
import {publicLegendSummaries,findPublicLegend} from './store';
import {legendCacheTag,type Collection} from './schema';

export const publicLegends=cache(async()=>{
  if(process.env.NEXT_STATIC_REVIEW!=='1') await connection();
  if(!process.env.DATABASE_URL) return [];
  return unstable_cache(publicLegendSummaries,['legends-index-v1'],{tags:['cms:legends-index'],revalidate:86400})();
});
export const publicLegend=cache(async(collection:Collection,slug:string)=>{
  if(process.env.NEXT_STATIC_REVIEW!=='1') await connection();
  if(!process.env.DATABASE_URL) return null;
  return unstable_cache(()=>findPublicLegend(collection,slug),['legend-v1',collection,slug],{tags:[legendCacheTag({collection,slug})],revalidate:86400})();
});
