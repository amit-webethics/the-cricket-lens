import {parseRecordsResponse,providerResponseSummary,recordsHost} from './contract';

export const providerHeaderNames=[
 'cb-loc','cb-reg','x-rapidapi-region','x-rapidapi-request-id','x-request-id',
 'x-ratelimit-requests-limit','x-ratelimit-requests-remaining','x-ratelimit-requests-reset',
 'x-ratelimit-rapid-free-plans-hard-limit-limit','x-ratelimit-rapid-free-plans-hard-limit-remaining',
 'x-ratelimit-rapid-free-plans-hard-limit-reset','content-type'
] as const;
export function selectProviderHeaders(headers:Headers,key:string){
 const result:Record<string,string>={};
 for(const name of providerHeaderNames){
  const value=headers.get(name);
  if(value!==null)result[name]=value.split(key||'\0').join('[redacted]').slice(0,240);
 }
 return result;
}
export function providerErrorCode(value:unknown):number|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 for(const code of [v.code,v.statusCode,v.status]){
  if((typeof code==='number'||typeof code==='string')&&/^[45]\d\d$/.test(String(code)))return Number(code);
 }
 return null;
}
export async function requestRecordsProvider(url:URL,key:string){
 const started=Date.now();
 const response=await fetch(url,{method:'GET',headers:{accept:'application/json','x-rapidapi-host':recordsHost,'x-rapidapi-key':key},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 const headers=selectProviderHeaders(response.headers,key);
 let payload:unknown=null,validJson=true;
 try{payload=await response.json();}catch{validJson=false;}
 return {httpStatus:response.status,headers,payload,validJson,providerCode:providerErrorCode(payload),elapsedMs:Date.now()-started};
}
export type ProviderResponse=Awaited<ReturnType<typeof requestRecordsProvider>>;
export function recordsProviderProblem(result:ProviderResponse,key:string,kind:'categories'|'records'){
 if(!result.validJson)return 'Provider returned invalid JSON.';
 if(result.httpStatus>=400||result.providerCode!==null)return 'Records API returned HTTP '+result.httpStatus+(result.providerCode!==null?' (provider code '+result.providerCode+')':'')+'. '+providerResponseSummary(result.payload,key);
 if(result.httpStatus<200||result.httpStatus>=300)return 'Records API returned HTTP '+result.httpStatus;
 if(kind==='records'){try{parseRecordsResponse(result.payload);}catch(e){return e instanceof Error?e.message:'Provider returned unsupported player rows.';}}
 else{
  // Connection test only: a nonempty object/array with category metadata, not a status-only body.
  const p=result.payload;
  if(!p||typeof p!=='object'||Object.keys(p).length===0||Object.keys(p).every(k=>['status','message','code','error','success','appIndex','ok'].includes(k)))return 'Provider returned no recognizable category metadata.';
  if(!Array.isArray(p)&&('error' in p||('success' in p&&p.success===false)||('ok' in p&&p.ok===false)))return 'Provider returned an error instead of categories.';
 }
 return null;
}
