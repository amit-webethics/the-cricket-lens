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
function recordObject(value:unknown):Record<string,unknown>|null{
 return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
}
function decodeJsonString(value:unknown):unknown{
 if(typeof value!=='string'||value.length>2_000_000)return value;
 try{return JSON.parse(value) as unknown;}catch{return value;}
}
// Accept a single serialized payload or a single explicit envelope only when
// its records schema is valid. Never infer records from arbitrary nested data.
function unwrapRecordsResponse(value:unknown):unknown{
 const decoded=decodeJsonString(value);
 const root=recordObject(decoded);
 if(!root||'headers' in root||'values' in root||root.success===false||root.ok===false||root.error||root.errors)return decoded;
 const candidates=['data','response','result','body'].map(k=>decodeJsonString(root[k])).filter(v=>payload.safeParse(v).success);
 return candidates.length===1?candidates[0]:decoded;
}
export function providerResponseSummary(value:unknown,secret:string){
 const redact=(message:string)=>message.split(secret||'\\0').join('[redacted]')
  .replace(/(?:https?:\\/\\/)[^\\s"'<>]+/gi,'[url redacted]')
  .replace(/[A-Za-z0-9_+=./-]{24,}/g,'[redacted]')
  .replace(/[\\r\\n\\t]+/g,' ').slice(0,240);
 const describe=(v:unknown)=>Array.isArray(v)?'array('+v.length+')':v===null?'null':typeof v;
 const root=recordObject(value);
 const decoded=recordObject(decodeJsonString(value));
 const obj=root??decoded;
 const keys=obj?Object.keys(obj).slice(0,15).map(k=>/^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(k)?redact(k):'[other]').join(', '):'none';
 const envelopes=obj?['data','response','result','body'].filter(k=>Object.prototype.hasOwnProperty.call(obj,k)).map(k=>{
  const child=recordObject(decodeJsonString(obj[k]));
  return k+'='+describe(obj[k])+(child?' ('+Object.keys(child).slice(0,10).map(n=>/^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(n)?redact(n):'[other]').join(', ')+')':'');
 }).join('; '):'';
 const messages:string[]=[];
 for(const candidate of [obj,recordObject(obj?.error),recordObject(obj?.data),recordObject(obj?.response),recordObject(obj?.result),recordObject(obj?.body)]){
  if(!candidate)continue;
  for(const k of ['message','error','errorMessage','error_description','detail','status','code']){
   const v=candidate[k];
   if(typeof v==='string'&&v.length&&messages.length<3)messages.push(k+'='+redact(v));
   else if((typeof v==='number'||typeof v==='boolean')&&messages.length<3)messages.push(k+'='+String(v));
  }
 }
 return 'root='+describe(value)+'; keys='+keys+(envelopes?'; envelopes='+envelopes:'')+(messages.length?'; provider details='+messages.join(' | '):'');
}
export function parseRecordsResponse(value:unknown){
 value=unwrapRecordsResponse(value);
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
