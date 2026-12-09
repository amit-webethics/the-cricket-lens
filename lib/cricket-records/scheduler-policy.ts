// A rolling limit includes failed provider calls, manual imports and diagnostics.
export const MAX_DAILY_RECORD_REQUESTS=100;
export function configuredRecordBudget(value:string|undefined){
 if(value===undefined||value.trim()==='')return MAX_DAILY_RECORD_REQUESTS;
 const n=Number(value);
 return Number.isInteger(n)&&n>=1&&n<=MAX_DAILY_RECORD_REQUESTS?n:45;
}
export function automaticCooldown(error:string|null|undefined,attemptedAt:Date|string,now=Date.now()){
 const match=/^Records API returned HTTP (\d+)(?: \(provider code (\d+)\))?/.exec(error||'');
 if(!match)return null;
 const codes=[Number(match[1]),Number(match[2])];
 const hours=codes.includes(401)||codes.includes(403)?6:codes.includes(429)?1:0;
 const until=new Date(attemptedAt).getTime()+hours*3600000;
 return hours&&Number.isFinite(until)&&until>now?new Date(until).toISOString():null;
}
