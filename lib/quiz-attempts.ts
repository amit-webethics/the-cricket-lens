import {createHash,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {database} from './cms/db';
import {attemptView,applyAnswer} from './quiz-ranking';
import {getPlayableQuiz,publicQuizDetails} from './quiz-catalog';
import {scoreQuiz,challengeDate} from './quizzes';
import type {Question} from './quizzes';
import {quizWeek} from './quiz-week';
import {CHAMPIONS_SQL,COUNTRY_RANKINGS_SQL,recognitionWindow,type ChampionRow,type CountryRanking} from './quiz-recognition';
import {playerIdentity,OVERALL_RANKING_SQL} from './quiz-hub-rules';
import type {QuizVisitor} from './quiz-visitor';
import {remainingQuizMs,elapsedQuizMs} from './quiz-timing';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
const guestDomain='@quiz-guest.invalid';
export const isGuestEmail=(email:string)=>email.endsWith(guestDomain);
const nameSchema=z.string().trim().min(2).max(60).regex(/^[\p{L}\p{M}\p{N} .’'-]+$/u,'Use a display name, not an email or link');
const identitySchema=z.object({name:nameSchema,email:z.email().max(254).transform(v=>v.toLowerCase()).refine(v=>!isGuestEmail(v)&&!v.endsWith('@quiz-player.invalid')),consent:z.literal(true)});
const tokenSchema=z.string().regex(/^[a-f0-9]{64}$/);
export const startSchema=identitySchema.extend({action:z.literal('start'),slug:z.string().max(80)});
export const requestSchema=z.discriminatedUnion('action',[startSchema,z.object({action:z.literal('guest-start'),slug:z.string().max(80)}),identitySchema.extend({action:z.literal('claim'),token:tokenSchema}),z.object({action:z.literal('claim-player'),token:tokenSchema,name:nameSchema,playerId:tokenSchema,consent:z.literal(true),shareCountry:z.boolean().optional()}),z.object({action:z.literal('resume'),token:tokenSchema}),z.object({action:z.literal('finish'),token:tokenSchema}),z.object({action:z.literal('answer'),token:tokenSchema,index:z.number().int().min(0).max(19),choice:z.number().int().min(0).max(3)}),z.object({action:z.literal('batch'),token:tokenSchema,answers:z.array(z.object({index:z.number().int().min(0).max(19),choice:z.number().int().min(0).max(3)})).min(1).max(20)})]);
type AttemptRow={guest:boolean;id:string;quiz_slug:string;period:string;questions:Question[];answers:number[];completed_at:Date|null;created_at:Date;deadline_at:Date|null;elapsed_ms:number|null;duration_seconds:number};
export class QuizRequestError extends Error{constructor(message:string,public status=400){super(message)}}
export async function limit(key:string,max:number){const sql=database();const rows=await sql<{attempts:number}[]>`INSERT INTO quiz_rate_limits(key,attempts) VALUES(${key},1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN quiz_rate_limits.started_at<now()-interval '15 minutes' THEN 1 ELSE quiz_rate_limits.attempts+1 END,started_at=CASE WHEN quiz_rate_limits.started_at<now()-interval '15 minutes' THEN now() ELSE quiz_rate_limits.started_at END RETURNING attempts`;if(rows[0].attempts>max)throw new QuizRequestError('Too many requests. Try again in 15 minutes.',429)}
function view(row:AttemptRow,leaderboardChanged=false){return {guest:row.guest,leaderboardChanged,...attemptView(row.questions,row.answers,!!row.completed_at||row.answers.length===row.questions.length),slug:row.quiz_slug,period:row.period,remainingMs:row.deadline_at&&!row.completed_at?remainingQuizMs(row.deadline_at):0,elapsedMs:row.elapsed_ms,durationSeconds:row.duration_seconds}}
export async function handleQuizRequest(input:unknown,ip:string,visitor:QuizVisitor={ip:null,country:null}){
 const data=requestSchema.parse(input);const sql=database();
 if(data.action==='start'||data.action==='guest-start'){
  const guest=data.action==='guest-start';
  await limit('start-ip:'+hash(ip),30);if(data.action==='start')await limit('start-email:'+hash(data.email),10);
  const ranked=await getPlayableQuiz(data.slug);if(!ranked)throw new QuizRequestError('Quiz not found',404);
  const duration=ranked.durationSeconds;
  const token=randomBytes(32).toString('hex');
  const name=data.action==='start'?data.name:'Anonymous';const email=data.action==='start'?data.email:hash(token)+guestDomain;
  if(guest&&Math.random()<0.03)await sql`DELETE FROM quiz_attempts WHERE email LIKE '%@quiz-guest.invalid' AND completed_at IS NULL AND created_at<now()-interval '2 days'`;
  // Only legacy untimed, unanswered attempts may restart. Timed attempts expose all prompts, so never reset their clock.
  const rows=await sql<AttemptRow[]>`INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions,deadline_at,duration_seconds,hidden,country_code,ip_address) VALUES(${hash(token)},${data.slug},${ranked.period},${name},${email},${sql.json(ranked.quiz.questions)},clock_timestamp()+${duration}*interval '1 second',${duration},${guest},${visitor.country},${visitor.ip}::inet)
  ON CONFLICT(quiz_slug,period,email) DO UPDATE SET token_hash=excluded.token_hash,display_name=excluded.display_name,questions=excluded.questions,created_at=now(),deadline_at=excluded.deadline_at,duration_seconds=excluded.duration_seconds,elapsed_ms=NULL,country_code=excluded.country_code,ip_address=excluded.ip_address
  WHERE quiz_attempts.completed_at IS NULL AND quiz_attempts.deadline_at IS NULL AND jsonb_array_length(quiz_attempts.answers)=0 AND quiz_attempts.created_at<now()-interval '30 minutes'
  RETURNING id,quiz_slug,period,questions,answers,completed_at,created_at,deadline_at,elapsed_ms,duration_seconds,(email LIKE '%@quiz-guest.invalid') AS guest`;
  if(!rows.length)throw new QuizRequestError('A ranked attempt already exists for this email. Resume it in the original browser. Only one ranked attempt is allowed for each quiz or daily challenge.',409);
  return {token,...view(rows[0])};
 }
 await limit('attempt:'+hash(data.token),120);
 if(data.action==='claim'||data.action==='claim-player'){
  const identity=data.action==='claim-player'?playerIdentity(data.playerId):data.email;
  await limit('claim-ip:'+hash(ip),30);await limit('claim-email:'+hash(identity),10);
  try{return await sql.begin(async tx=>{
   const [row]=await tx<AttemptRow[]>`SELECT id,quiz_slug,period,questions,answers,completed_at,created_at,deadline_at,elapsed_ms,duration_seconds,(email LIKE '%@quiz-guest.invalid') AS guest FROM quiz_attempts WHERE token_hash=${hash(data.token)} FOR UPDATE`;
   if(!row||!row.completed_at)throw new QuizRequestError('Complete the quiz before joining the leaderboard.',409);
   if(!row.guest)return view(row);
   if(row.quiz_slug==='daily'&&row.period!==challengeDate())throw new QuizRequestError('This daily challenge has ended. Play today’s challenge.',409);
   const [updated]=await tx<AttemptRow[]>`UPDATE quiz_attempts SET display_name=${data.name},email=${identity},hidden=false,public_country_code=CASE WHEN ${data.action==='claim-player'&&data.shareCountry===true} THEN country_code ELSE NULL END WHERE id=${row.id} RETURNING id,quiz_slug,period,questions,answers,completed_at,created_at,deadline_at,elapsed_ms,duration_seconds,false AS guest`;
   return view(updated,true);
  })}catch(error){if((error as {code?:string}).code==='23505')throw new QuizRequestError('A ranked result already exists for this player. Only one ranked result is allowed per quiz or daily challenge.',409);throw error}
 }
 return sql.begin(async tx=>{
  const rows=await tx<AttemptRow[]>`SELECT id,quiz_slug,period,questions,answers,completed_at,created_at,deadline_at,elapsed_ms,duration_seconds,(email LIKE '%@quiz-guest.invalid') AS guest FROM quiz_attempts WHERE token_hash=${hash(data.token)} FOR UPDATE`;
  let row=rows[0];if(!row)throw new QuizRequestError('This quiz session was not found.',404);
  if(row.completed_at)return view(row);
  // Existing untimed, unfinished attempts receive a one-time timer when resumed.
  if(!row.deadline_at){
   if(row.quiz_slug==='daily'&&row.period!==challengeDate())throw new QuizRequestError('This daily challenge has ended. Start today’s challenge.',409);
   const updated=await tx<AttemptRow[]>`UPDATE quiz_attempts SET deadline_at=clock_timestamp()+${row.duration_seconds}*interval '1 second' WHERE id=${row.id} RETURNING id,quiz_slug,period,questions,answers,completed_at,created_at,deadline_at,elapsed_ms,duration_seconds,(email LIKE '%@quiz-guest.invalid') AS guest`;
   row=updated[0];
  }
  const now=Date.now();
  const expired=remainingQuizMs(row.deadline_at!,now)===0;
  let answers=row.answers;
  if(!expired&&(data.action==='answer'||data.action==='batch')){
   const items=data.action==='batch'?data.answers:[data];
   try{for(const item of items)answers=applyAnswer(row.questions,answers,item.index,item.choice)}catch(e){throw new QuizRequestError(e instanceof Error?e.message:'Invalid answer')}
  }
  const done=expired||answers.length===row.questions.length;
  if(done||answers.length!==row.answers.length){
   const elapsed=done?elapsedQuizMs(row.deadline_at!,now,row.duration_seconds):null;
   await tx`UPDATE quiz_attempts SET answers=${tx.json(answers)},score=${done?scoreQuiz(row.questions,answers):null},elapsed_ms=${elapsed},completed_at=CASE WHEN ${done} THEN clock_timestamp() ELSE NULL END WHERE id=${row.id}`;
   return view({...row,answers,elapsed_ms:elapsed,completed_at:done?new Date(now):null},done&&!row.guest);
  }
  return view(row);
 });
}
export type LeaderboardRow={display_name:string;score:number;rank:number;elapsed_ms?:number|null;total:number;quizzes_played?:number};
export async function getLeaderboard(slug:string){
 if(slug==='champions'){
  const window=recognitionWindow(challengeDate());
  const rows=await database().unsafe<ChampionRow[]>(CHAMPIONS_SQL,[window.day,window.weekStart,window.from]);
  return {slug,period:window.day,title:'Daily and Weekly Champions',rows};
 }
 if(slug==='countries'){
  const rows=await database().unsafe<CountryRanking[]>(COUNTRY_RANKINGS_SQL);
  return {slug,period:'all-time',title:'Country Leaderboard',rows};
 }
 if(slug==='overall'){
  const rows=await database().unsafe<LeaderboardRow[]>(OVERALL_RANKING_SQL);
  return {slug,period:'all-time',title:'Overall Cricket Leaderboard',rows};
 }
 if(slug==='weekly'){
  const week=quizWeek(challengeDate());
  const rows=await database()<LeaderboardRow[]>`WITH totals AS (SELECT email,(array_agg(display_name ORDER BY completed_at DESC,id DESC))[1] AS display_name,sum(score)::int AS score,sum(jsonb_array_length(questions))::int AS total,CASE WHEN count(elapsed_ms)=count(*) THEN sum(elapsed_ms)::int ELSE NULL END AS elapsed_ms,max(completed_at) AS last_play FROM quiz_attempts WHERE quiz_slug='daily' AND period>=${week.start} AND period<=${week.end} AND completed_at IS NOT NULL AND hidden=false AND email NOT LIKE '%@quiz-guest.invalid' GROUP BY email) SELECT display_name,score,total,elapsed_ms,row_number() OVER(ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email)::int AS rank FROM totals ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email LIMIT 10`;
  return {slug,period:week.period,title:'Weekly Cricket Challenge',rows};
 }
 // Public leaderboard lookups reuse the catalog index, including for unknown slugs.
 const ranked=await publicQuizDetails(slug);if(!ranked)throw new QuizRequestError('Quiz not found',404);
 const sql=database();const rows=await sql<{display_name:string;score:number;rank:number;elapsed_ms:number|null;total:number}[]>`SELECT display_name,score,elapsed_ms,jsonb_array_length(questions)::int AS total,(row_number() OVER(ORDER BY score DESC,elapsed_ms ASC NULLS LAST,completed_at,id))::int AS rank FROM quiz_attempts WHERE quiz_slug=${slug} AND period=${ranked.period} AND completed_at IS NOT NULL AND hidden=false ORDER BY score DESC,elapsed_ms ASC NULLS LAST,completed_at,id LIMIT 10`;
 return {slug,period:ranked.period,title:ranked.quiz.title,rows:rows.map(r=>({rank:r.rank,display_name:r.display_name,score:r.score,elapsed_ms:r.elapsed_ms,total:r.total}))};
}
export async function adminQuizResults(page=1){const sql=database();const rows=await sql<{id:string;quiz_slug:string;period:string;display_name:string;score:number;completed_at:Date;hidden:boolean;elapsed_ms:number|null;total:number}[]>`SELECT id,quiz_slug,period,display_name,score,completed_at,hidden,elapsed_ms,jsonb_array_length(questions)::int AS total FROM quiz_attempts WHERE completed_at IS NOT NULL AND email NOT LIKE '%@quiz-guest.invalid' ORDER BY completed_at DESC,id DESC LIMIT 51 OFFSET ${(page-1)*50}`;return {items:rows.slice(0,50),hasNext:rows.length>50,page}}
export async function moderateQuizResult(id:string,hidden:boolean){const sql=database();const rows=await sql`UPDATE quiz_attempts SET hidden=${hidden} WHERE id=${id} AND completed_at IS NOT NULL AND email NOT LIKE '%@quiz-guest.invalid' RETURNING id`;if(!rows.length)throw new QuizRequestError('Result not found',404);return {ok:true}}
