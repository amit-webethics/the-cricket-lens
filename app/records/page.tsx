import type {Metadata} from 'next';
import {absoluteUrl} from '../../lib/seo';
import {defaultRecordSelection,parseRecordParams,type PublicRecordsResult} from '../../lib/cricket-records/view-contract';
import {readPublicRecords} from '../../lib/cricket-records/public';
import RecordsExplorer from './RecordsExplorer';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'International Cricket Records | The Cricket Lens',description:'Explore Test, ODI and T20I batting and bowling cricket records by year, team and opposition.',alternates:{canonical:absoluteUrl('/records/')}};
export default async function RecordsIndex({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const raw=await searchParams;
 const params=new URLSearchParams();
 for(const [key,value] of Object.entries(raw))if(typeof value==='string')params.set(key,value);
 const parsed=parseRecordParams(params);
 const filters=parsed.success?parsed.data:defaultRecordSelection;
 let initial:PublicRecordsResult|null=null;
 try{initial=await readPublicRecords(filters);}catch{console.error('Initial public cricket records read failed');}
 return <RecordsExplorer initialFilters={filters} initial={initial} invalid={!parsed.success}/>;
}
