import {createHash,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {database} from './cms/db';
import {rankedQuiz,attemptView,applyAnswer} from './quiz-ranking';
import {scoreQuiz,challengeDate} from './quizzes';
import type {Question} from './quizzes';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
const tokenSchema=z.string().regex(/^[a-f0-9]{64}$/);
export const startSchema=z.object({action:z.literal('start'),slug:z.string().max(80),name:z.string().trim().min(2).max(60).regex(/^[\p{L}\p{M}\p{N} .’'-]+$/u,'Use a display name, not an email or link'),email:z.email().max(254).transform(v=>v.toLowerCase()),consent:z.literal(true)});
export const requestSchema=z.discriminatedUnion('action',[startSchema,z.object({action:z.literal('resume'),token:tokenSchema}),z.object({action:z.literal('answer'),token:tokenSchema,index:z.number().int().min(0).max(9),choice:z.number().int().min(0).max(3)})]);
type AttemptRow={id:string;quiz_slug:string;period:string;questions:Question[];answers:number[];completed_at:Date|null;created_at:Date};
export class QuizRequestError extends Error{constructor(message:string,public status=400){super(message)}}
async function limit(key:string,max:number){const sql=database();const rows=await sql<{attempts:number}[]>`INSERT INTO quiz_rate_limits(key,attempts) VALUES(${key},1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN quiz_rate_limits.started_at<now()-interval '15 minutes' THEN 1 ELSE quiz_rate_limits.attempts+1 END,started_at=CASE WHEN quiz_rate_limits.started_at<now()-interval '15 minutes' THEN now() ELSE quiz_rate_limits.started_at END RETURNING attempts`;if(rows[0].attempts>max)throw new QuizRequestError('Too many requests. Try again in 15 minutes.',429)}
function view(row:AttemptRow){return {...attemptView(row.questions,row.answers),slug:row.quiz_slug,period:row.period}}
export async function handleQuizRequest(input:unknown,ip:string){
 const data=requestSchema.parse(input);const sql=database();
 if(data.action==='start'){
  await limit('start-ip:'+hash(ip),30);await limit('start-email:'+hash(data.email),10);
  const ranked=rankedQuiz(data.slug);if(!ranked)throw new QuizRequestError('Quiz not found',404);
  const token=randomBytes(32).toString('hex');
  // An abandoned, unanswered attempt may be restarted after 30 minutes. Answered attempts never reset.
  const rows=await sql<AttemptRow[]>`INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions) VALUES(${hash(token)},${data.slug},${ranked.period},${data.name},${data.email},${sql.json(ranked.quiz.questions)})
  ON CONFLICT(quiz_slug,period,email) DO UPDATE SET token_hash=excluded.token_hash,display_name=excluded.display_name,questions=excluded.questions,created_at=now()
  WHERE quiz_attempts.completed_at IS NULL AND jsonb_array_length(quiz_attempts.answers)=0 AND quiz_attempts.created_at<now()-interval '30 minutes'
  RETURNING id,quiz_slug,period,questions,answers,completed_at,created_at`;
  if(!rows.length)throw new QuizRequestError('A ranked attempt already exists for this email. Resume it in the original browser. Only one ranked attempt is allowed for each quiz or daily challenge.',409);
  return {token,...view(rows[0])};
 }
 await limit('attempt:'+hash(data.token),120);
 return sql.begin(async tx=>{
  const rows=await tx<AttemptRow[]>`SELECT id,quiz_slug,period,questions,answers,completed_at,created_at FROM quiz_attempts WHERE token_hash=${hash(data.token)} FOR UPDATE`;
  const row=rows[0];if(!row)throw new QuizRequestError('This quiz session was not found.',404);
  if(data.action==='resume')return view(row);
  if(!row.completed_at&&row.quiz_slug==='daily'&&row.period!==challengeDate())throw new QuizRequestError('This daily challenge has ended. Start today’s challenge.',409);
  let answers:number[];try{answers=applyAnswer(row.questions,row.answers,data.index,data.choice)}catch(e){throw new QuizRequestError(e instanceof Error?e.message:'Invalid answer')}
  if(answers.length!==row.answers.length){
   const done=answers.length===row.questions.length;
   await tx`UPDATE quiz_attempts SET answers=${tx.json(answers)},score=${done?scoreQuiz(row.questions,answers):null},completed_at=CASE WHEN ${done} THEN now() ELSE NULL END WHERE id=${row.id}`;
  }
  return view({...row,answers});
 });
}
export type LeaderboardRow={display_name:string;score:number;rank:number};
export async function getLeaderboard(slug:string){
 const ranked=rankedQuiz(slug);if(!ranked)throw new QuizRequestError('Quiz not found',404);
 const sql=database();const rows=await sql<{display_name:string;score:number;rank:number}[]>`SELECT display_name,score,(row_number() OVER(ORDER BY score DESC,completed_at,id))::int AS rank FROM quiz_attempts WHERE quiz_slug=${slug} AND period=${ranked.period} AND completed_at IS NOT NULL AND hidden=false ORDER BY score DESC,completed_at,id LIMIT 10`;
 return {slug,period:ranked.period,title:ranked.quiz.title,rows:rows.map(r=>({rank:r.rank,display_name:r.display_name,score:r.score}))};
}
export async function adminQuizResults(){const sql=database();return sql<{id:string;quiz_slug:string;period:string;display_name:string;score:number;completed_at:Date;hidden:boolean}[]>`SELECT id,quiz_slug,period,display_name,score,completed_at,hidden FROM quiz_attempts WHERE completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 200`}
export async function moderateQuizResult(id:string,hidden:boolean){const sql=database();const rows=await sql`UPDATE quiz_attempts SET hidden=${hidden} WHERE id=${id} AND completed_at IS NOT NULL RETURNING id`;if(!rows.length)throw new QuizRequestError('Result not found',404);return {ok:true}}
