import {datasetInput,type DatasetInput} from './contract';
export const defaultRecordSelection:DatasetInput={statsType:'mostRuns',matchType:1,year:0,team:0,opponent:0};
export type RecordSelection={year:number;team:number;opponent:number;rowCount:number};
export type PublicRecordData={headers:string[];rows:(string|number|null)[][];updatedAt:string};
export type PublicRecordsResult={dataset:PublicRecordData|null;selections:RecordSelection[]};
export function recordsParams(x:DatasetInput){
 return new URLSearchParams({statsType:x.statsType,matchType:String(x.matchType),year:String(x.year),team:String(x.team),opponent:String(x.opponent)}).toString();
}
export function parseRecordParams(p:URLSearchParams){
 return datasetInput.safeParse({statsType:p.get('statsType')??'mostRuns',matchType:Number(p.get('matchType')??1),year:Number(p.get('year')??0),team:Number(p.get('team')??0),opponent:Number(p.get('opponent')??0)});
}
export function availableFilterValues(selections:RecordSelection[],filters:DatasetInput,field:'year'|'team'|'opponent'){
 const fields=['year','team','opponent'] as const;
 return [...new Set([0,filters[field],...selections.filter(s=>fields.every(k=>k===field||s[k]===filters[k])).map(s=>s[field])])].sort((a,b)=>field==='year'?b-a:a-b);
}
