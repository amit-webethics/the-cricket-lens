import {unstable_cache} from 'next/cache';
import {createHash,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {database} from './cms/db';
import type {QuizVisitor} from './quiz-visitor';
import {limit,QuizRequestError} from './quiz-attempts';
import {practiceSettings,practiceResult} from './quiz-practice-rules';
import {publicQuestion} from './quiz-ranking';
import type {Question} from './quizzes';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const inputSchema=z.discriminatedUnion('action',[practiceSettings.extend({action:z.literal('start')}),z.object({action:z.literal('finish'),token:z.string().regex(/^[a-f0-9]{64}$/),answers:z.array(z.number().int().min(0).max(3).nullable()).min(5).max(20)})]);
const cachedPracticeCategories=unstable_cache(async()=>{
 return database()<{category:string;count:number}[]>`SELECT category,count(*)::int AS count FROM quiz_bank WHERE active=true GROUP BY category ORDER BY category`;
},['quiz-practice-categories-v3'],{tags:['quiz:catalog'],revalidate:86400});
export async function practiceCategories(){return cachedPracticeCategories();}
export async function handlePractice(input:unknown,ip:string,visitor:QuizVisitor={ip:null,country:null}){
 const data=inputSchema.parse(input);const sql=database();
 if(data.action==='start'){
  await limit('practice-ip:'+hash(ip),30);
  const bank=await sql<Question[]>`SELECT id,prompt,options,correct,source,'' AS explanation FROM quiz_bank WHERE active=true AND (${data.category}='Mixed' OR category=${data.category}) AND (${data.difficulty}='mixed' OR difficulty=${data.difficulty}) ORDER BY random() LIMIT ${data.count}`;
  if(bank.length!==data.count)throw new QuizRequestError('Not enough verified questions for these settings. Choose Mixed or fewer questions.',400);
  const token=randomBytes(32).toString('hex');
  await sql`INSERT INTO quiz_practice_attempts(token_hash,questions,seconds_per_question,country_code,ip_address) VALUES(${hash(token)},${sql.json(bank)},${data.time},${visitor.country},${visitor.ip}::inet)`;
  // Remove only abandoned sessions; preserve all completed scores.
  if(Math.random()<0.03)await sql`DELETE FROM quiz_practice_attempts WHERE completed_at IS NULL AND created_at<now()-interval '2 days'`;
  return {token,questions:bank.map(publicQuestion)};
 }
 await limit('practice-session:'+hash(data.token),20);
 return sql.begin(async tx=>{
  const [row]=await tx<{questions:Question[];seconds_per_question:number;created_at:Date;result:(ReturnType<typeof practiceResult>&{answers?:(number|null)[]})|null}[]>`SELECT questions,seconds_per_question,created_at,result FROM quiz_practice_attempts WHERE token_hash=${hash(data.token)} FOR UPDATE`;
  if(!row)throw new QuizRequestError('Practice session expired. Start another round.',404);
  if(row.result){const {answers:storedAnswers,...summary}=row.result;return summary;}
  if(data.answers.length!==row.questions.length)throw new QuizRequestError('Invalid number of answers.');
  const elapsed=Date.now()-new Date(row.created_at).getTime(),max=row.questions.length*row.seconds_per_question*1000;
  // Practice is unranked. The per-question countdown is client-side, with an overall server expiry.
  if(elapsed>max+30000)throw new QuizRequestError('Practice session expired. Start another round.',409);
  const result=practiceResult(row.questions,data.answers,Math.max(0,Math.min(elapsed,max)));
  await tx`UPDATE quiz_practice_attempts SET result=${tx.json({...result,answers:data.answers})},completed_at=clock_timestamp() WHERE token_hash=${hash(data.token)}`;
  return result;
 });
}
