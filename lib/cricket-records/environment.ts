import {createHash} from 'node:crypto';

const fingerprint=(value:string)=>createHash('sha256').update(value,'utf8').digest('hex').slice(0,16);

export function recordsEnvironmentDiagnostics(){
 const dedicated=process.env.RAPIDAPI_RECORDS_KEY?.trim();
 const key=dedicated||process.env.RAPIDAPI_KEY?.trim();
 let databaseTargetFingerprint:string|null=null;
 try{
  const url=new URL(process.env.DATABASE_URL??'');
  // Neon pooled and direct URLs for one endpoint should compare equally.
  const host=url.hostname.toLowerCase().replace(/-pooler(?=\.)/,'');
  databaseTargetFingerprint=fingerprint(host+':'+(url.port||'5432')+url.pathname);
 }catch{/* Invalid or missing connection URL: do not disclose it. */}
 return {
  apiKeyConfigured:!!key,
  apiKeySource:dedicated?'RAPIDAPI_RECORDS_KEY':key?'RAPIDAPI_KEY':null,
  apiKeyFingerprint:key?fingerprint(key):null,
  databaseTargetFingerprint,
  environment:process.env.VERCEL_ENV??'local',
  functionRegion:process.env.VERCEL_REGION??null,
  commit:process.env.VERCEL_GIT_COMMIT_SHA?.slice(0,12)??null
 };
}
