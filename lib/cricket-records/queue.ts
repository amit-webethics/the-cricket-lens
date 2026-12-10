import {randomUUID} from 'node:crypto';
import {database} from '../cms/db';
import {datasetInput,type DatasetInput} from './contract';
import {initialQueue,retryDelayHours} from './queue-plan';
import {recordBudget,syncRecordDataset} from './store';

type QueueCounts={total:number;pending:number;due:number;running:number;failed:number};
export async function queueStatus():Promise<QueueCounts&{paused:boolean}>{
 const sql=database();
 const [settings]=await sql<{paused:boolean}[]>`SELECT paused FROM cricket_record_queue_settings WHERE id=1`;
 const [counts]=await sql<QueueCounts[]>`SELECT count(*)::int AS total,
 count(*) FILTER(WHERE last_success IS NULL)::int AS pending,
 count(*) FILTER(WHERE due_at<=now() AND (lease_until IS NULL OR lease_until<now()))::int AS due,
 count(*) FILTER(WHERE lease_until>now())::int AS running,
 count(*) FILTER(WHERE failures>0)::int AS failed FROM cricket_record_queue`;
 return {...counts,paused:!!settings?.paused};
}
export async function setQueuePaused(paused:boolean){
 await database()`UPDATE cricket_record_queue_settings SET paused=${paused} WHERE id=1`;
 return queueStatus();
}
export async function reconcileStoredRecordsQueue(){
 const sql=database();
 await sql`UPDATE cricket_record_queue q SET last_success=d.updated_at,due_at=d.updated_at+make_interval(days=>q.refresh_days),failures=0,last_error=NULL
 FROM cricket_record_datasets d
 WHERE (q.stats_type,q.match_type,q.record_year,q.team_id,q.opponent_id)=(d.stats_type,d.match_type,d.record_year,d.team_id,d.opponent_id)
 AND (q.last_success IS NULL OR q.last_success<d.updated_at) AND (q.lease_until IS NULL OR q.lease_until<now())
 AND jsonb_array_length(d.rows)>0`;
}
export async function seedRecordsQueue(){
 const sql=database();
 const currentYear=new Date().getUTCFullYear();
 const jobs=initialQueue(currentYear);
 for(let i=0;i<jobs.length;i+=500){
  await sql`INSERT INTO cricket_record_queue(stats_type,match_type,record_year,team_id,opponent_id,priority,refresh_days,due_at,last_success)
   SELECT j."statsType",j."matchType",j.year,j.team,j.opponent,j.priority,j."refreshDays",
    COALESCE(d.updated_at+make_interval(days=>j."refreshDays"),now()),d.updated_at
   FROM jsonb_to_recordset(${sql.json(jobs.slice(i,i+500))}::jsonb)
    AS j("statsType" text,"matchType" integer,year integer,team integer,opponent integer,priority integer,"refreshDays" integer)
   LEFT JOIN cricket_record_datasets d ON (d.stats_type,d.match_type,d.record_year,d.team_id,d.opponent_id)=(j."statsType",j."matchType",j.year,j.team,j.opponent)
   ON CONFLICT DO NOTHING`;
 }
 await reconcileStoredRecordsQueue();
 return queueStatus();
}
export async function enqueueRecords(input:DatasetInput){
 const x=datasetInput.parse(input);
 await database()`INSERT INTO cricket_record_queue(stats_type,match_type,record_year,team_id,opponent_id,priority,refresh_days)
 VALUES(${x.statsType},${x.matchType},${x.year},${x.team},${x.opponent},5,30)
 ON CONFLICT(stats_type,match_type,record_year,team_id,opponent_id) DO UPDATE SET due_at=now(),priority=LEAST(cricket_record_queue.priority,5)`;
 return queueStatus();
}
async function claim(refreshOnly:boolean){
 const sql=database();
 const token=randomUUID();
 const rows=await sql`WITH candidate AS (
  SELECT stats_type,match_type,record_year,team_id,opponent_id
  FROM cricket_record_queue WHERE due_at<=now() AND (lease_until IS NULL OR lease_until<now())
  AND (NOT ${refreshOnly} OR last_success IS NOT NULL)
  AND EXISTS(SELECT 1 FROM cricket_record_queue_settings WHERE id=1 AND NOT paused)
  ORDER BY (last_success IS NOT NULL),priority,record_year DESC,due_at
  LIMIT 1 FOR UPDATE SKIP LOCKED
 )
 UPDATE cricket_record_queue q SET lease_token=${token},lease_until=now()+interval '5 minutes'
 FROM candidate c WHERE (q.stats_type,q.match_type,q.record_year,q.team_id,q.opponent_id)=(c.stats_type,c.match_type,c.record_year,c.team_id,c.opponent_id)
 RETURNING q.*`;
 return rows[0]?{job:rows[0],token}:null;
}
export async function runRecordsQueue(maxJobs=45,timeBudgetMs=230000){
 if(process.env.CRICKET_RECORDS_ENABLED!=='true')return {processed:0,saved:0,failed:0,reason:'Imports disabled'};
 const sql=database();
 const start=Date.now();
 let processed=0,saved=0,failed=0,reason='Batch complete';
 if((await queueStatus()).paused)return {processed,saved,failed,reason:'Queue paused'};
 await reconcileStoredRecordsQueue();
 const [usage]=await sql`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
 const limit=Math.min(Math.max(0,recordBudget()-usage.used),Math.max(0,maxJobs));
 if(!limit)return {processed,saved,failed,reason:'Daily request budget reached'};
 // A bounded worker uses durable leases; sequential processing stops immediately
 // on authentication, quota or unknown response-contract errors.
 while(processed<limit&&Date.now()-start<timeBudgetMs-15000){
  const refreshOnly=processed>=10&&processed%4===0;
  const claimed=await claim(refreshOnly)||await claim(false);
  if(!claimed){reason='No due datasets or queue paused';break;}
  const {job,token}=claimed;
  try{
   const input=datasetInput.parse({statsType:job.stats_type,matchType:job.match_type,year:job.record_year,team:job.team_id,opponent:job.opponent_id});
   const result=await syncRecordDataset(input,{missingOnly:job.last_success===null});
   await sql`UPDATE cricket_record_queue q SET last_success=d.updated_at,due_at=d.updated_at+make_interval(days=>q.refresh_days),
    lease_token=NULL,lease_until=NULL,failures=0,last_error=NULL FROM cricket_record_datasets d
    WHERE q.lease_token=${token} AND (q.stats_type,q.match_type,q.record_year,q.team_id,q.opponent_id)=(d.stats_type,d.match_type,d.record_year,d.team_id,d.opponent_id)`;
   if(!result.skipped)saved++;
   processed++;
  }catch(error){
   const message=error instanceof Error?error.message:'Synchronization failed';
   const blocked=/^(Records API request budget reached|This dataset is already synchronizing|Configure RAPIDAPI|Records import is disabled)/.test(message);
   if(blocked){
    await sql`UPDATE cricket_record_queue SET lease_token=NULL,lease_until=NULL WHERE lease_token=${token}`;
    reason=message;break;
   }
   await sql`UPDATE cricket_record_queue SET failures=failures+1,last_error=${message.slice(0,300)},
    due_at=now()+make_interval(hours=>${retryDelayHours(Number(job.failures)+1)}),
    lease_token=NULL,lease_until=NULL WHERE lease_token=${token}`;
   failed++;processed++;
   if(/^(Provider returned|Provider row|Records API returned HTTP (401|403|429))/.test(message)||/^Records API returned HTTP \d+ \(provider code (401|403|429)\)/.test(message)){reason=message;break;}
  }
 }
 return {processed,saved,failed,reason};
}
