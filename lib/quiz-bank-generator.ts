import {database} from './cms/db';
import {BANK_CANDIDATES_SQL,BANK_INSERT_SQL} from './quiz-bank-generator-sql';
export async function expandQuizBank(target=500,limit=500,dryRun=false){
 if(!Number.isInteger(target)||target<1||target>2000||!Number.isInteger(limit)||limit<1||limit>500)throw new Error('Invalid quiz bank target or batch size');
 const db=database();
 return db.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(20261224)`;
  const [before]=await tx<{active:number}[]>`SELECT count(*)::int AS active FROM quiz_bank WHERE active`;
  if(dryRun){
   const [available]=await tx.unsafe<{available:number}[]>(BANK_CANDIDATES_SQL+' SELECT count(*)::int AS available FROM eligible');
   return {active:before.active,available:available.available,wouldAdd:Math.min(limit,Math.max(0,target-before.active),available.available),added:0};
  }
  if(before.active>=target)return {active:before.active,added:0};
  const [row]=await tx.unsafe<{added:number}[]>(BANK_INSERT_SQL,[limit,target]);
  return {active:before.active+row.added,added:row.added};
 });
}
