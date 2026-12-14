import {revalidateTag} from 'next/cache';
import {NextRequest,NextResponse} from 'next/server';
import {isAdmin} from '../../../../lib/neon/server';
import {sameOrigin} from '../../../../lib/cms/auth';
import {datasetInput} from '../../../../lib/cricket-records/contract';
import {recordSyncStatus,syncRecordDataset,readRecordDataset,diagnoseRecordsProvider,listStoredRecordDatasets} from '../../../../lib/cricket-records/store';
import {queueStatus,seedRecordsQueue,setQueuePaused,runRecordsQueue,enqueueRecords} from '../../../../lib/cricket-records/queue';
import {recordsEnvironmentDiagnostics} from '../../../../lib/cricket-records/environment';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 if(!await isAdmin())return json({error:'Unauthorized'},401);
 try{return json({...await recordSyncStatus(),queue:await queueStatus(),enabled:process.env.CRICKET_RECORDS_ENABLED==='true',environmentDiagnostics:recordsEnvironmentDiagnostics()});}
 catch{return json({error:'Records database unavailable. Run the migration first.'},503);}
}
export async function POST(request:NextRequest){
 if(!sameOrigin(request))return json({error:'Request origin is not allowed'},403);
 if(!await isAdmin())return json({error:'Unauthorized'},401);
 let raw:unknown;
 try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 if(raw&&typeof raw==='object'&&'action' in raw){
  try{
   if((raw.action==='testCategories'||raw.action==='testRecords')&&'input' in raw){
    const input=datasetInput.safeParse(raw.input);
    if(!input.success)return json({error:'Invalid record filters'},400);
    try{return json(await diagnoseRecordsProvider(raw.action==='testCategories'?'categories':'records',input.data));}
    catch(e){const message=e instanceof Error?e.message:'Diagnostic failed';return json({error:/^(Configure RAPIDAPI|Records API request budget reached|This dataset is already synchronizing)/.test(message)?message:'Diagnostic failed. Check database and server logs.'},502);}
   }
   if(raw.action==='listStored'){
    const offset='offset' in raw&&typeof raw.offset==='number'&&Number.isSafeInteger(raw.offset)&&raw.offset>=0?raw.offset:0;
    return json({datasets:await listStoredRecordDatasets(offset)});
   }
   if(raw.action==='readStored'&&'input' in raw){
    const input=datasetInput.safeParse(raw.input);
    if(!input.success)return json({error:'Invalid record filters'},400);
    return json({dataset:await readRecordDataset(input.data)});
   }
   if(raw.action==='seed')return json(await seedRecordsQueue());
   if(raw.action==='pause')return json(await setQueuePaused(true));
   if(raw.action==='resume')return json(await setQueuePaused(false));
   if(raw.action==='run'){const result=await runRecordsQueue(8,42000);revalidateTag('records:public','max');return json(result);}
   if(raw.action==='enqueue'&&'input' in raw){
    const input=datasetInput.safeParse(raw.input);
    if(!input.success)return json({error:'Invalid record filters'},400);
    return json(await enqueueRecords(input.data));
   }
   return json({error:'Invalid queue action'},400);
  }catch{return json({error:'Queue operation failed. Check database migration and logs.'},503);}
 }
 const parsed=datasetInput.safeParse(raw);
 if(!parsed.success)return json({error:'Invalid record filters'},400);
 try{
  const result=await syncRecordDataset(parsed.data,{missingOnly:!!raw&&typeof raw==='object'&&'missingOnly' in raw&&raw.missingOnly===true});
  revalidateTag('records:public','max');return json({...result,dataset:await readRecordDataset(parsed.data)});
 }catch(e){
  const message=e instanceof Error?e.message:'Synchronization failed';
  const safe=/^(Records import is disabled|Configure RAPIDAPI|Records API|This dataset|Provider returned|Provider row|Records synchronization failed)/.test(message);
  return json({error:safe?message:'Records synchronization failed. Check the database migration and server logs.'},502);
 }
}
