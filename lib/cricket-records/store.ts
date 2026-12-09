import {database} from '../cms/db';
import {configuredRecordBudget} from './scheduler-policy';
import {datasetInput, type DatasetInput, parseRecordsResponse, providerResponseSummary, recordsHost, recordsUrl} from './contract';
import {requestRecordsProvider,recordsProviderProblem,type ProviderResponse} from './provider';

export async function readRecordDataset(input:DatasetInput){
 const x=datasetInput.parse(input);
 const sql=database();
 const rows=await sql`SELECT headers,rows,filters,player_ids,updated_at FROM cricket_record_datasets
 WHERE stats_type=${x.statsType} AND match_type=${x.matchType} AND record_year=${x.year}
 AND team_id=${x.team} AND opponent_id=${x.opponent}`;
 return rows[0]??null;
}
export type StoredRecordSummary={stats_type:string;match_type:number;record_year:number;team_id:number;opponent_id:number;row_count:number;updated_at:string|Date};
export async function listStoredRecordDatasets(offset=0,limit=50){
 const sql=database();
 return sql<StoredRecordSummary[]>`SELECT stats_type,match_type,record_year,team_id,opponent_id,jsonb_array_length(rows)::int AS row_count,updated_at
 FROM cricket_record_datasets ORDER BY updated_at DESC,match_type,stats_type,record_year,team_id,opponent_id LIMIT ${limit} OFFSET ${offset}`;
}
export async function storedBaseDatasets(){
 const sql=database();
 return sql<StoredRecordSummary[]>`SELECT stats_type,match_type,record_year,team_id,opponent_id,jsonb_array_length(rows)::int AS row_count,updated_at
 FROM cricket_record_datasets WHERE team_id=0 AND opponent_id=0 AND record_year IN (0,${new Date().getUTCFullYear()}) AND jsonb_array_length(rows)>0`;
}
export async function availableRecordSelections(statsType:string){
 const sql=database();
 return sql<StoredRecordSummary[]>`SELECT stats_type,match_type,record_year,team_id,opponent_id,jsonb_array_length(rows)::int AS row_count,updated_at
 FROM cricket_record_datasets WHERE stats_type=${statsType} AND jsonb_array_length(rows)>0
 ORDER BY (record_year=0 AND team_id=0 AND opponent_id=0) DESC,record_year DESC,match_type,team_id,opponent_id LIMIT 30`;
}
export async function recordSyncStatus(){
 const sql=database();
 const [usage]=await sql`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
 const [total]=await sql`SELECT count(*)::int AS datasets,COALESCE(sum(jsonb_array_length(rows)),0)::int AS player_rows FROM cricket_record_datasets`;
 const attempts=await sql`SELECT id::text,stats_type,match_type,record_year,team_id,opponent_id,started_at,finished_at,status,row_count,error_message FROM cricket_record_sync_attempts ORDER BY started_at DESC LIMIT 50`;
 return {used:usage.used,limit:recordBudget(),datasets:total.datasets,playerRows:total.player_rows,baseDatasets:await storedBaseDatasets(),attempts};
}
export function recordBudget(){
 return configuredRecordBudget(process.env.RAPIDAPI_RECORDS_REQUEST_LIMIT);
}
function recordsCredentials(){
 const recordsKey=process.env.RAPIDAPI_RECORDS_KEY?.trim();
 const key=recordsKey||process.env.RAPIDAPI_KEY?.trim();
 const keySource=recordsKey?'RAPIDAPI_RECORDS_KEY':'RAPIDAPI_KEY';
 if(!key)throw new Error('Configure RAPIDAPI_RECORDS_KEY or RAPIDAPI_KEY on the server.');
 return {key,keySource};
}
async function reserveRecordsRequest(x:DatasetInput,missingOnly=false){
 // The schema validates matchType at runtime; narrow the inferred optional property before SQL interpolation.
 const matchType=x.matchType;
 if(matchType!==1&&matchType!==2&&matchType!==3)throw new Error('Invalid record match type.');
 const sql=database();
 const id=await sql.begin(async tx=>{
  await tx`SELECT id FROM cricket_record_sync_lock WHERE id=1 FOR UPDATE`;
  if(missingOnly){
   const [existing]=await tx`SELECT jsonb_array_length(rows)::int AS row_count FROM cricket_record_datasets WHERE stats_type=${x.statsType} AND match_type=${matchType} AND record_year=${x.year} AND team_id=${x.team} AND opponent_id=${x.opponent} AND jsonb_array_length(rows)>0`;
   if(existing)return {id:null,rowCount:Number(existing.row_count)};
  }
  const [usage]=await tx`SELECT count(*)::int AS used FROM cricket_record_sync_attempts WHERE started_at>now()-interval '24 hours'`;
  if(usage.used>=recordBudget())throw new Error('Records API request budget reached.');
  const pending=await tx`SELECT id FROM cricket_record_sync_attempts WHERE stats_type=${x.statsType} AND match_type=${matchType}
   AND record_year=${x.year} AND team_id=${x.team} AND opponent_id=${x.opponent}
   AND status='running' AND started_at>now()-interval '2 minutes' LIMIT 1`;
  if(pending.length)throw new Error('This dataset is already synchronizing.');
  const [attempt]=await tx`INSERT INTO cricket_record_sync_attempts(stats_type,match_type,record_year,team_id,opponent_id)
   VALUES(${x.statsType},${matchType},${x.year},${x.team},${x.opponent}) RETURNING id::text`;
  return {id:String(attempt.id),rowCount:0};
 });
 return id;
}
export async function syncRecordDataset(input:DatasetInput,options:{missingOnly?:boolean}={}){
 const x=datasetInput.parse(input);
 // Explicit opt-in after confirming provider storage and redistribution rights.
 if(process.env.CRICKET_RECORDS_ENABLED!=='true')throw new Error('Records import is disabled. Confirm data usage rights before enabling it.');
 const {key,keySource}=recordsCredentials();
 const sql=database();
 const reservation=await reserveRecordsRequest(x,!!options.missingOnly);
 if(!reservation.id)return {rowCount:reservation.rowCount,skipped:true,providerHeaders:undefined};
 const id=reservation.id;
 const url=recordsUrl(x);
 let upstream:ProviderResponse|undefined;
 try{
  upstream=await requestRecordsProvider(url,key);
  const problem=recordsProviderProblem(upstream,key,'records');
  if(problem)throw new Error(problem);
  const snapshot=parseRecordsResponse(upstream.payload);
  await sql.begin(async tx=>{
   // Serialize completion with new reservations, so a missing-only request cannot race a successful save.
   await tx`SELECT id FROM cricket_record_sync_lock WHERE id=1 FOR UPDATE`;
   await tx`INSERT INTO cricket_record_datasets(stats_type,match_type,record_year,team_id,opponent_id,headers,rows,filters,player_ids)
    VALUES(${x.statsType},${x.matchType},${x.year},${x.team},${x.opponent},${tx.json(snapshot.headers)},${tx.json(snapshot.rows)},${tx.json(JSON.parse(JSON.stringify(snapshot.filters)))},${tx.json(snapshot.playerIds)})
    ON CONFLICT(stats_type,match_type,record_year,team_id,opponent_id) DO UPDATE
    SET headers=EXCLUDED.headers,rows=EXCLUDED.rows,filters=EXCLUDED.filters,player_ids=EXCLUDED.player_ids,updated_at=now()`;
   await tx`UPDATE cricket_record_sync_attempts SET status='success',finished_at=now(),row_count=${snapshot.rows.length} WHERE id=${id}::bigint`;
   await tx`UPDATE cricket_record_queue SET last_success=now(),due_at=now()+make_interval(days=>refresh_days),failures=0,last_error=NULL
   WHERE stats_type=${x.statsType} AND match_type=${x.matchType} AND record_year=${x.year} AND team_id=${x.team} AND opponent_id=${x.opponent}`;
  });
  return {rowCount:snapshot.rows.length,skipped:false,providerHeaders:upstream.headers};
 }catch(error){
  const safeMessage=error instanceof Error&&/^(Records API returned HTTP|Provider returned|Provider row)/.test(error.message)?error.message:'Records synchronization failed.';
  const message=safeMessage+' [HTTP '+(upstream?.httpStatus??'unavailable')+'; '+url.host+url.pathname+url.search+'; credential source: '+keySource+']'+(upstream?' Provider response: '+providerResponseSummary(upstream.payload,key)+'; headers: '+JSON.stringify(upstream.headers):'');
  await sql`UPDATE cricket_record_sync_attempts SET status='failed',finished_at=now(),error_message=${message} WHERE id=${id}::bigint`;
  throw new Error(message);
 }
}

export async function diagnoseRecordsProvider(kind:'categories'|'records',input:DatasetInput){
 const x=datasetInput.parse(input);
 const {key,keySource}=recordsCredentials();
 // Diagnostics use the same quota lock and attempt ledger but a distinct label.
 // No player dataset is written, and no additional migration is required.
 const sql=database();
 const {id}=await reserveRecordsRequest({...x,statsType:kind==='categories'?'diagnostic:categories':'diagnostic:'+x.statsType});
 if(!id)throw new Error('Diagnostic reservation failed.');
 const url=kind==='categories'?new URL('https://'+recordsHost+'/stats/v1/topstats'):recordsUrl(x);
 let result:ProviderResponse;
 try{result=await requestRecordsProvider(url,key);}
 catch{
  const error='Records API request failed before a readable HTTP response.';
  await sql`UPDATE cricket_record_sync_attempts SET status='failed',finished_at=now(),error_message=${error} WHERE id=${id}::bigint`;
  return {ok:false,kind,url:url.href,keySource,requestHeaders:{accept:'application/json','x-rapidapi-host':recordsHost},httpStatus:null,providerCode:null,headers:{},elapsedMs:null,rowCount:null,summary:'No readable upstream response',error};
 }
 const problem=recordsProviderProblem(result,key,kind);
 const rowCount=!problem&&kind==='records'?parseRecordsResponse(result.payload).rows.length:null;
 const summary=providerResponseSummary(result.payload,key);
 const history=problem?problem+'; '+summary+'; headers: '+JSON.stringify(result.headers):null;
 await sql`UPDATE cricket_record_sync_attempts SET status=${problem?'failed':'success'},finished_at=now(),row_count=${rowCount},error_message=${history} WHERE id=${id}::bigint`;
 return {ok:!problem,kind,url:url.href,keySource,requestHeaders:{accept:'application/json','x-rapidapi-host':recordsHost},httpStatus:result.httpStatus,providerCode:result.providerCode,headers:result.headers,elapsedMs:result.elapsedMs,rowCount,summary,error:problem};
}
