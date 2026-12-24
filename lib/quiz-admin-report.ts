import {database} from './cms/db';
import {COMPLETED_QUIZZES_SQL} from './quiz-admin-report-sql';
type Completed={id:string;quiz_slug:string;period:string;display_name:string;country_code:string|null;ip_address:string|null;score:number;total:number;elapsed_ms:number|null;completed_at:Date;visibility:'Private'|'Hidden'|'Public'};
export async function completedQuizzes(page:number,pageSize=50){
 const offset=(page-1)*pageSize;
 const rows=await database().unsafe<Completed[]>(COMPLETED_QUIZZES_SQL+' SELECT * FROM completed ORDER BY completed_at DESC,id DESC LIMIT $1 OFFSET $2',[pageSize+1,offset]);
 return {items:rows.slice(0,pageSize),page,hasNext:rows.length>pageSize};
}
export async function expireQuizIps(){
 const sql=database();
 await sql.begin(async tx=>{
  await tx`UPDATE quiz_attempts SET ip_address=NULL WHERE ip_address IS NOT NULL AND created_at<now()-interval '90 days'`;
  await tx`UPDATE quiz_practice_attempts SET ip_address=NULL WHERE ip_address IS NOT NULL AND created_at<now()-interval '90 days'`;
 });
}
