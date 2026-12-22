import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {connection} from 'next/server';
import {momentStore} from './moment-store';
import {momentCacheTag} from './moment-schema';
export const publicMoment=cache(async(slug:string)=>{
 if(process.env.NEXT_STATIC_REVIEW==='1'||!process.env.DATABASE_URL)return null;
 await connection();return unstable_cache(()=>momentStore().published(slug),['public-moment-v1',slug],{tags:[momentCacheTag(slug)],revalidate:86400})();
});
export const publicMomentSummaries=cache(async()=>{
 if(process.env.NEXT_STATIC_REVIEW==='1'||!process.env.DATABASE_URL)return [];
 await connection();return unstable_cache(()=>momentStore().summaries(),['public-moments-v1'],{tags:['cms:moments-index'],revalidate:86400})();
});
