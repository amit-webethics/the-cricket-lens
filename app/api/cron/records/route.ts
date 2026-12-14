import {revalidateTag} from 'next/cache';
import {NextRequest,NextResponse} from 'next/server';
import {runRecordsQueue,seedRecordsQueue,queueStatus} from '../../../../lib/cricket-records/queue';
import {recordBudget} from '../../../../lib/cricket-records/store';
import {automaticCooldown} from '../../../../lib/cricket-records/scheduler-policy';
import {database} from '../../../../lib/cms/db';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return json({error:'Unauthorized'},401);
 if(process.env.CRICKET_RECORDS_ENABLED!=='true')return json({ok:true,reason:'Records imports disabled'});
 try{
  const sql=database();
  const queue=await queueStatus();
  if(queue.paused)return json({ok:true,processed:0,reason:'Queue paused'});
  const [usage]=await sql<{used:number}[]>`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
  const limit=recordBudget();
  if(usage.used>=limit)return json({ok:true,processed:0,used:usage.used,limit,reason:'Daily request budget reached'});
  // Stop scheduled retries temporarily after an upstream authorization or rate-limit failure.
  // A successful manual connection test does not bypass the rolling quota.
  const [latest]=await sql<{status:string;error_message:string|null;started_at:Date}[]>`SELECT status,error_message,started_at FROM cricket_record_sync_attempts WHERE stats_type NOT LIKE 'diagnostic:%' ORDER BY started_at DESC,id DESC LIMIT 1`;
  const until=latest?.status==='failed'?automaticCooldown(latest.error_message,latest.started_at):null;
  if(until)return json({ok:true,processed:0,used:usage.used,limit,reason:'Provider cooldown',resumeAfter:until});
  const batch=request.nextUrl.searchParams.get('batch')==='1';
  // The existing daily Vercel cron expands the queue. Frequent triggers only seed
  // if it is empty; every worker reconciles already-saved datasets before claiming.
  if(!batch||Number(queue.total)===0)await seedRecordsQueue();
  const result=await runRecordsQueue(batch?12:100,batch?90000:210000);if(result.saved>0)revalidateTag('records:public','max');
  const [after]=await sql<{used:number}[]>`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
  return json({ok:true,...result,used:after.used,limit});
 }catch{console.error('Records cron failed');return json({error:'Records cron failed'},500);}
}
