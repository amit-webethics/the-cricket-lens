import {database} from '../cms/db';
import {datasetInput,type DatasetInput} from './contract';
import type {PublicRecordsResult,PublicRecordData} from './view-contract';
export async function readPublicRecords(input:DatasetInput):Promise<PublicRecordsResult>{
 const x=datasetInput.parse(input);
 if(process.env.CRICKET_RECORDS_PUBLIC_ENABLED==='false')throw new Error('Records unavailable');
 // One indexed query per view. Only the exact selection returns its full leaderboard.
 const sql=database();
 const rows=await sql`SELECT record_year,team_id,opponent_id,jsonb_array_length(rows)::int AS row_count,updated_at,
 CASE WHEN (record_year,team_id,opponent_id)=(${x.year},${x.team},${x.opponent}) THEN headers END AS selected_headers,
 CASE WHEN (record_year,team_id,opponent_id)=(${x.year},${x.team},${x.opponent}) THEN rows END AS selected_rows
 FROM cricket_record_datasets WHERE stats_type=${x.statsType} AND match_type=${x.matchType} AND jsonb_array_length(rows)>0
 ORDER BY record_year DESC,team_id,opponent_id`;
 const selected=rows.find(r=>r.record_year===x.year&&r.team_id===x.team&&r.opponent_id===x.opponent);
 const dataset:PublicRecordData|null=selected&&Array.isArray(selected.selected_headers)&&Array.isArray(selected.selected_rows)?{
  headers:selected.selected_headers,rows:selected.selected_rows,updatedAt:new Date(selected.updated_at).toISOString()
 }:null;
 return {dataset,selections:rows.map(r=>({year:Number(r.record_year),team:Number(r.team_id),opponent:Number(r.opponent_id),rowCount:Number(r.row_count)}))};
}
