import {z} from 'zod';

export const recordGroups = [
 {label:'Batting',items:[
  {id:'mostRuns',label:'Most Runs'},{id:'highestScore',label:'Highest Scores'},
  {id:'highestAvg',label:'Best Batting Average'},{id:'highestSr',label:'Best Batting Strike Rate'},
  {id:'mostHundreds',label:'Most Hundreds'},{id:'mostFifties',label:'Most Fifties'},
  {id:'mostFours',label:'Most Fours'},{id:'mostSixes',label:'Most Sixes'},
  {id:'mostNineties',label:'Most Nineties'}
 ]},
 {label:'Bowling',items:[
  {id:'mostWickets',label:'Most Wickets'},{id:'lowestAvg',label:'Best Bowling Average'},
  {id:'bestBowlingInnings',label:'Best Bowling Figures'},{id:'mostFiveWickets',label:'Most Five-Wicket Hauls'},
  {id:'lowestEcon',label:'Best Economy'},{id:'lowestSr',label:'Best Bowling Strike Rate'}
 ]}
] as const;
export const recordCategories=recordGroups.flatMap<{id:string;label:string}>(g=>[...g.items]);
export const recordFormats=[{id:1,label:'Test'},{id:2,label:'ODI'},{id:3,label:'T20I'}] as const;
export const recordTeams=[
 {id:2,label:'India'},{id:3,label:'Pakistan'},{id:4,label:'Australia'},{id:5,label:'Sri Lanka'},
 {id:6,label:'Bangladesh'},{id:9,label:'England'},{id:10,label:'West Indies'},
 {id:11,label:'South Africa'},{id:12,label:'Zimbabwe'},{id:13,label:'New Zealand'},
 {id:27,label:'Ireland'},{id:96,label:'Afghanistan'}
] as const;
const teamId=z.number().int().refine(id=>id===0||recordTeams.some(t=>t.id===id));
export const datasetInput=z.object({
 statsType:z.string().refine(id=>recordCategories.some(c=>c.id===id)),
 matchType:z.union([z.literal(1),z.literal(2),z.literal(3)]),
 year:z.number().int().refine(y=>y===0||(y>=1877&&y<=new Date().getUTCFullYear())).default(0),
 team:teamId.default(0),opponent:teamId.default(0)
}).refine(x=>!x.team||!x.opponent||x.team!==x.opponent,{message:'Team and opposition must differ'});
export type DatasetInput=z.infer<typeof datasetInput>;
export const recordsHost='cricbuzz-cricket2.p.rapidapi.com';
export function recordsUrl(input:DatasetInput){
 const x=datasetInput.parse(input);
 const url=new URL('https://'+recordsHost+'/stats/v1/topstats/0');
 url.searchParams.set('statsType',x.statsType);
 url.searchParams.set('matchType',String(x.matchType));
 if(x.year)url.searchParams.set('year',String(x.year));
 if(x.team)url.searchParams.set('team',String(x.team));
 if(x.opponent)url.searchParams.set('opponent',String(x.opponent));
 return url;
}
export function initialDatasets(year=0):DatasetInput[]{
 return recordFormats.flatMap(f=>recordCategories.map(c=>({statsType:c.id,matchType:f.id,year,team:0,opponent:0})));
}
// This parser deliberately fails closed until a populated live response confirms
// the provider's row shape. A filter-only response must never erase saved data.
const cell=z.union([z.string(),z.number(),z.null()]);
const row=z.union([z.array(cell),z.object({values:z.array(cell)}).transform(r=>r.values)]);
const payload=z.object({
 headers:z.array(z.string().min(1)).min(1),
 values:z.array(row).min(1),
 filter:z.record(z.string(),z.unknown()).optional()
});
export function parseRecordsResponse(value:unknown){
 const result=payload.safeParse(value);
 if(!result.success){
  const object=value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
  const shape=(key:string)=>{
   if(!object||!Object.prototype.hasOwnProperty.call(object,key))return 'missing';
   const v=object[key];
   return Array.isArray(v)?'array('+v.length+')':v===null?'null':typeof v;
  };
  const first=object&&Array.isArray(object.values)?object.values[0]:undefined;
  const firstRow=Array.isArray(first)?first:first&&typeof first==='object'&&'values' in first?first.values:undefined;
  const firstCells=Array.isArray(firstRow)?String(firstRow.length):'unavailable';
  const issues=result.error.issues.slice(0,3).map(i=>i.path.map(p=>typeof p==='number'?String(p):['headers','values','filter'].includes(String(p))?String(p):'?').join('.')+':'+i.code).join(', ');
  throw new Error('Provider returned no supported player rows; existing dataset preserved. Response shape: headers='+shape('headers')+'; values='+shape('values')+'; filter='+shape('filter')+'; first row cells='+firstCells+'; validation='+issues+'.');
 }
 const {headers,values,filter}=result.data;
 const playerIds:(string|null)[]=[];
 const rows=values.map(r=>{
  if(r.length===headers.length+1&&typeof r[0]==='string'&&/^\d+$/.test(r[0])){
   playerIds.push(r[0]);return r.slice(1);
  }
  if(r.length===headers.length){playerIds.push(null);return r;}
  throw new Error('Provider row and header counts do not match.');
 });
 return {headers,rows,playerIds,filters:filter??{}};
}
