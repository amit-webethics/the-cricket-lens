import {NextRequest,NextResponse} from 'next/server';
import {isAdmin} from '../../../../lib/neon/server';
import {sameOrigin} from '../../../../lib/cms/auth';
import {datasetInput} from '../../../../lib/cricket-records/contract';
import {recordSyncStatus,syncRecordDataset,readRecordDataset} from '../../../../lib/cricket-records/store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 if(!await isAdmin())return json({error:'Unauthorized'},401);
 try{return json({...await recordSyncStatus(),enabled:process.env.CRICKET_RECORDS_ENABLED==='true'});}
 catch{return json({error:'Records database unavailable. Run the migration first.'},503);}
}
export async function POST(request:NextRequest){
 if(!sameOrigin(request))return json({error:'Request origin is not allowed'},403);
 if(!await isAdmin())return json({error:'Unauthorized'},401);
 let raw:unknown;
 try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 const parsed=datasetInput.safeParse(raw);
 if(!parsed.success)return json({error:'Invalid record filters'},400);
 try{
  const result=await syncRecordDataset(parsed.data);
  return json({...result,dataset:await readRecordDataset(parsed.data)});
 }catch(e){
  const message=e instanceof Error?e.message:'Synchronization failed';
  const safe=/^(Records import is disabled|Configure RAPIDAPI|Records API|This dataset|Provider returned|Provider row|Records synchronization failed)/.test(message);
  return json({error:safe?message:'Records synchronization failed. Check the database migration and server logs.'},502);
 }
}
