import {database} from '../cms/db';
import {datasetInput, type DatasetInput, parseRecordsResponse, providerResponseSummary, recordsHost, recordsUrl} from './contract';

export async function readRecordDataset(input:DatasetInput){
 const x=datasetInput.parse(input);
 const sql=database();
 const rows=await sql`SELECT headers,rows,filters,player_ids,updated_at FROM cricket_record_datasets
 WHERE stats_type=${x.statsType} AND match_type=${x.matchType} AND record_year=${x.year}
 AND team_id=${x.team} AND opponent_id=${x.opponent}`;
 return rows[0]??null;
}
export async function recordSyncStatus(){
 const sql=database();
 const [usage]=await sql`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
 const [total]=await sql`SELECT count(*)::int AS datasets FROM cricket_record_datasets`;
 const attempts=await sql`SELECT id::text,stats_type,match_type,record_year,team_id,opponent_id,started_at,finished_at,status,row_count,error_message FROM cricket_record_sync_attempts ORDER BY started_at DESC LIMIT 50`;
 return {used:usage.used,limit:recordBudget(),datasets:total.datasets,attempts};
}
export function recordBudget(){
 const n=Number(process.env.RAPIDAPI_RECORDS_REQUEST_LIMIT??45);
 return Number.isInteger(n)&&n>=1&&n<=90?n:45;
}
export async function syncRecordDataset(input:DatasetInput){
 const x=datasetInput.parse(input);
 // Explicit opt-in after confirming provider storage and redistribution rights.
 if(process.env.CRICKET_RECORDS_ENABLED!=='true')throw new Error('Records import is disabled. Confirm data usage rights before enabling it.');
 const recordsKey=process.env.RAPIDAPI_RECORDS_KEY?.trim();
 const key=recordsKey||process.env.RAPIDAPI_KEY?.trim();
 const keySource=recordsKey?'RAPIDAPI_RECORDS_KEY':'RAPIDAPI_KEY';
 if(!key)throw new Error('Configure RAPIDAPI_RECORDS_KEY or RAPIDAPI_KEY on the server.');
 const sql=database();
 const id=await sql.begin(async tx=>{
  await tx`SELECT id FROM cricket_record_sync_lock WHERE id=1 FOR UPDATE`;
  const [usage]=await tx`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
  if(usage.used>=recordBudget())throw new Error('Records API request budget reached.');
  const pending=await tx`SELECT id FROM cricket_record_sync_attempts WHERE stats_type=${x.statsType} AND match_type=${x.matchType}
   AND record_year=${x.year} AND team_id=${x.team} AND opponent_id=${x.opponent}
   AND status='running' AND started_at>now()-interval '2 minutes' LIMIT 1`;
  if(pending.length)throw new Error('This dataset is already synchronizing.');
  const [attempt]=await tx`INSERT INTO cricket_record_sync_attempts(stats_type,match_type,record_year,team_id,opponent_id)
   VALUES(${x.statsType},${x.matchType},${x.year},${x.team},${x.opponent}) RETURNING id::text`;
  return String(attempt.id);
 });
 const url=recordsUrl(x);
 let httpStatus:number|undefined;
 let responseSummary='';
 try{
  const response=await fetch(url,{headers:{'x-rapidapi-host':recordsHost,'x-rapidapi-key':key},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  httpStatus=response.status;
  if(!response.ok)throw new Error('Records API returned HTTP '+response.status);
  let payload:unknown;
  try{payload=await response.json();}catch{throw new Error('Provider returned no supported player rows; existing dataset preserved. Response was not valid JSON.');}
  let snapshot:ReturnType<typeof parseRecordsResponse>;
  try{snapshot=parseRecordsResponse(payload);}catch(error){
   responseSummary=providerResponseSummary(payload,key);
   throw error;
  }
  await sql.begin(async tx=>{
   await tx`INSERT INTO cricket_record_datasets(stats_type,match_type,record_year,team_id,opponent_id,headers,rows,filters,player_ids)
    VALUES(${x.statsType},${x.matchType},${x.year},${x.team},${x.opponent},${tx.json(snapshot.headers)},${tx.json(snapshot.rows)},${tx.json(JSON.parse(JSON.stringify(snapshot.filters)))},${tx.json(snapshot.playerIds)})
    ON CONFLICT(stats_type,match_type,record_year,team_id,opponent_id) DO UPDATE
    SET headers=EXCLUDED.headers,rows=EXCLUDED.rows,filters=EXCLUDED.filters,player_ids=EXCLUDED.player_ids,updated_at=now()`;
   await tx`UPDATE cricket_record_sync_attempts SET status='success',finished_at=now(),row_count=${snapshot.rows.length} WHERE id=${id}::bigint`;
  });
  return {rowCount:snapshot.rows.length};
 }catch(error){
  const safeMessage=error instanceof Error&&/^(Records API returned HTTP|Provider returned|Provider row)/.test(error.message)?error.message:'Records synchronization failed.';
  const message=safeMessage+' [HTTP '+(httpStatus??'unavailable')+'; '+url.host+url.pathname+url.search+'; credential source: '+keySource+']'+(responseSummary?' Provider response: '+responseSummary:'');
  await sql`UPDATE cricket_record_sync_attempts SET status='failed',finished_at=now(),error_message=${message} WHERE id=${id}::bigint`;
  throw new Error(message);
 }
}
