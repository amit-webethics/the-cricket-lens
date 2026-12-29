import {database} from './cms/db';
import {COMPLETED_QUIZZES_SQL,RANKED_ATTEMPT_REVIEW_SQL,PRACTICE_ATTEMPT_REVIEW_SQL,DELETE_PRIVATE_ATTEMPT_SQL,DELETE_PRIVATE_PRACTICE_SQL} from './quiz-admin-report-sql';
import {buildAttemptReview,type AttemptReview} from './quiz-admin-review';
type Completed={id:string;quiz_slug:string;period:string;display_name:string;score:number;total:number;elapsed_ms:number|null;completed_at:Date;visibility:'Private'|'Hidden'|'Public'};
export async function completedQuizzes(page:number,pageSize=50){
 const offset=(page-1)*pageSize;
 const rows=await database().unsafe<Completed[]>(COMPLETED_QUIZZES_SQL+' SELECT id,quiz_slug,period,display_name,score,total,elapsed_ms,completed_at,visibility FROM completed ORDER BY completed_at DESC,id DESC LIMIT $1 OFFSET $2',[pageSize+1,offset]);
 return {items:rows.slice(0,pageSize),page,hasNext:rows.length>pageSize};
}
export async function expireQuizIps(){
 const sql=database();
 await sql.begin(async tx=>{
  await tx`UPDATE quiz_attempts SET ip_address=NULL WHERE ip_address IS NOT NULL AND created_at<now()-interval '90 days'`;
  await tx`UPDATE quiz_practice_attempts SET ip_address=NULL WHERE ip_address IS NOT NULL AND created_at<now()-interval '90 days'`;
 });
}

type ReviewRow={id:string;quiz_slug:string;period:string;display_name:string;status:'Public'|'Private';hidden:boolean;country_code:string|null;ip_address:string|null;score:number|null;total:number;elapsed_ms:number|null;completed_at:Date;questions:unknown;answers:unknown};
export type CompletedQuizReview=Omit<ReviewRow,'questions'|'answers'|'completed_at'>&{completed_at:string;review:AttemptReview};
export async function completedQuizReview(id:string):Promise<CompletedQuizReview|null>{
 const practice=id.startsWith('practice-');
 const [row]=await database().unsafe<ReviewRow[]>(practice?PRACTICE_ATTEMPT_REVIEW_SQL:RANKED_ATTEMPT_REVIEW_SQL,[practice?id.slice(9):id]);
 if(!row)return null;
 const {questions,answers,completed_at,...summary}=row;
 return {...summary,completed_at:completed_at.toISOString(),review:buildAttemptReview(questions,answers)};
}

export async function deletePrivateQuizResult(id:string):Promise<boolean>{
 const practice=id.startsWith('practice-');
 const rows=await database().unsafe<{id:string}[]>(practice?DELETE_PRIVATE_PRACTICE_SQL:DELETE_PRIVATE_ATTEMPT_SQL,[practice?id.slice(9):id]);
 return rows.length===1;
}
