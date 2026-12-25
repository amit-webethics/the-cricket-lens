import {unstable_cache} from 'next/cache';
import {cache} from 'react';
import {quizDisplayDetails,type PublicQuizDetails} from './quiz-public-details';
import {RAPID_FIRE,rapidSelection,uniqueQuizCards,normalizedTitle,questionSetKey} from './quiz-hub-rules';
import {randomUUID} from 'node:crypto';
import {starterBank} from './quiz-starter-bank';
import {database} from './cms/db';
import {quizzes,challengeDate} from './quizzes';
import type {Question,Quiz} from './quizzes';
import {QUIZ_DURATION_SECONDS} from './quiz-timing';
import {questionSaveSchema,questionImportSchema,quizSaveSchema,dailySaveSchema,daySchema,dailySelection} from './quiz-catalog-rules';
type BankRow={id:string;prompt:string;options:string[];correct:number;category:string;difficulty:string;source:string;active:boolean;revision:number};
type CatalogRow={slug:string;title:string;topic:string;difficulty:string;description:string;status:string;publish_at:Date|null;duration_seconds:number;question_ids:string[];snapshot:Question[]|null;revision:number};
type DailyRow={day:string;questions:Question[];duration_seconds:number;manual:boolean};
export type Playable={quiz:Quiz;period:string;durationSeconds:number};
const question=(r:BankRow):Question=>({id:r.id,prompt:r.prompt,options:r.options,correct:r.correct,source:r.source,explanation:''});
const catalogItem=(r:CatalogRow)=>({slug:r.slug,title:r.title,topic:r.topic,difficulty:r.difficulty,description:r.description,status:r.status,publishAt:r.publish_at?new Date(r.publish_at).toISOString():null,durationSeconds:r.duration_seconds,questionIds:r.question_ids,revision:r.revision});
export type PublicQuiz=Quiz&{durationSeconds:number};
const asQuiz=(r:CatalogRow):PublicQuiz=>({slug:r.slug,title:r.title,topic:r.topic,difficulty:r.difficulty,description:r.description,questions:r.snapshot||[],durationSeconds:r.duration_seconds});
const asDaily=(row:DailyRow):Playable=>({quiz:{slug:'daily',title:'Daily Cricket Challenge',topic:'Mixed cricket',difficulty:'Mixed',description:'A rotating selection of cricket questions. Beat the clock and compare your score.',questions:row.questions},period:row.day,durationSeconds:row.duration_seconds});
export async function seedQuizCatalog(){
 const sql=database();await sql.begin(async tx=>{
  const difficulties:Record<string,string[]>={"world-cup-history":["medium","easy","hard","easy","medium","hard","medium","medium","easy","hard"],"player-careers":["easy","easy","easy","medium","medium","medium","hard","hard","easy","medium"],"world-cup-2023-records":["medium","medium","easy","medium","easy","hard","medium","hard","easy","medium"]};
  for(const q of quizzes){
   for(const [i,item] of q.questions.entries())await tx`INSERT INTO quiz_bank(id,prompt,options,correct,category,difficulty,source,active) VALUES(${item.id},${item.prompt},${tx.json(item.options)},${item.correct},${q.topic},${difficulties[q.slug]?.[i]||'mixed'},${item.source},true) ON CONFLICT DO NOTHING`;
   await tx`INSERT INTO quiz_catalog(slug,title,topic,difficulty,description,status,publish_at,duration_seconds,question_ids,snapshot)
    VALUES(${q.slug},${q.title},${q.topic},'mixed',${q.description},'published',now(),COALESCE((SELECT duration_seconds FROM quiz_config WHERE slug=${q.slug}),${QUIZ_DURATION_SECONDS}),${tx.json(q.questions.map(x=>x.id))},${tx.json(q.questions)}) ON CONFLICT(slug) DO NOTHING`;
  }
  for(const q of starterBank)await tx`INSERT INTO quiz_bank(id,prompt,options,correct,category,difficulty,source,active) VALUES(${q.id},${q.prompt},${tx.json([...q.options])},${q.correct},${q.category},${q.difficulty},${q.source},false) ON CONFLICT DO NOTHING`;
 });
}
export async function listBank(){return database()<BankRow[]>`SELECT id,prompt,options,correct,category,difficulty,source,active,revision FROM quiz_bank ORDER BY category,prompt,id`}
export async function saveBankQuestion(input:unknown){
 const q=questionSaveSchema.parse(input);const sql=database();
 return sql.begin(async tx=>{
  // Serialize activation changes, retaining at least ten active daily questions.
  await tx`SELECT pg_advisory_xact_lock(721301)`;
  if(q.id){
   const rows=await tx<BankRow[]>`SELECT * FROM quiz_bank WHERE id=${q.id} FOR UPDATE`;
   if(!rows.length||rows[0].revision!==q.revision)throw new Error('EDIT_CONFLICT');
   if(rows[0].active&&!q.active){
    const [count]=await tx<{count:number}[]>`SELECT count(*)::int AS count FROM quiz_bank WHERE active=true`;
    if(count.count<=10)throw new Error('Choose at least ten active questions for the daily challenge before deactivating another.');
   }
   await tx`UPDATE quiz_bank SET prompt=${q.prompt},options=${tx.json(q.options)},correct=${q.correct},category=${q.category},difficulty=${q.difficulty},source=${q.source},active=${q.active},revision=revision+1,updated_at=now() WHERE id=${q.id}`;
   return {id:q.id};
  }
  const id=randomUUID();await tx`INSERT INTO quiz_bank(id,prompt,options,correct,category,difficulty,source,active) VALUES(${id},${q.prompt},${tx.json(q.options)},${q.correct},${q.category},${q.difficulty},${q.source},${q.active})`;return {id};
 });
}
export async function importBank(input:unknown){
 const items=questionImportSchema.parse(input);const sql=database();return sql.begin(async tx=>{
  const inserted:string[]=[],skipped:string[]=[];
  for(const q of items){const id=randomUUID();const rows=await tx`INSERT INTO quiz_bank(id,prompt,options,correct,category,difficulty,source,active) VALUES(${id},${q.prompt},${tx.json(q.options)},${q.correct},${q.category},${q.difficulty},${q.source},false) ON CONFLICT DO NOTHING RETURNING id`;if(rows.length)inserted.push(id);else skipped.push(q.prompt)}
  return {imported:inserted.length,skipped};
 });
}
function resolveSelection(rows:BankRow[],ids:string[]){
 const byId=new Map(rows.filter(r=>r.active).map(r=>[r.id,r]));
 return ids.map(id=>{const r=byId.get(id);if(!r)throw new Error('Choose only active questions from the question bank.');return question(r)});
}
export async function listCatalog(){const rows=await database()<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug<>'quick-play' ORDER BY updated_at DESC,slug`;return rows.map(catalogItem)}
export async function saveCatalog(input:unknown){
 const q=quizSaveSchema.parse(input);const sql=database();
 return sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(721301)`;
  const [old]=await tx<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug=${q.slug} FOR UPDATE`;
  if(old&&old.revision!==q.revision||!old&&q.revision)throw new Error('EDIT_CONFLICT');
  if(old?.status==='archived')throw new Error('Choose a new slug to duplicate an archived quiz.');
  if(old?.status==='published'&&(q.status==='draft'||JSON.stringify(q.questionIds)!==JSON.stringify(old.question_ids)||q.publishAt!==new Date(old.publish_at!).toISOString()))throw new Error('Choose a new quiz slug for changes to published questions or publication date.');
  if(!old&&q.status==='archived')throw new Error('Choose draft or published for a new quiz.');
  const others=await tx<{title:string;question_ids:string[]}[]>`SELECT title,question_ids FROM quiz_catalog WHERE slug<>${q.slug} AND status<>'archived'`;
  if(q.status!=='archived'&&others.some(item=>normalizedTitle(item.title)===normalizedTitle(q.title)||questionSetKey(item.question_ids.map(id=>({id})))===questionSetKey(q.questionIds.map(id=>({id})))))throw new Error('A quiz with this title or question set already exists.');
  const snapshot=old?.snapshot|| (q.status==='published'?resolveSelection(await tx<BankRow[]>`SELECT * FROM quiz_bank WHERE id IN (SELECT jsonb_array_elements_text(${tx.json(q.questionIds)}::jsonb))`,q.questionIds):null);
  const date=q.status==='published'?(q.publishAt||new Date().toISOString()):old?.publish_at||null;
  if(old){
   await tx`UPDATE quiz_catalog SET title=${q.title},topic=${q.topic},difficulty=${q.difficulty},description=${q.description},status=${q.status},publish_at=${date},duration_seconds=${q.durationSeconds},question_ids=${tx.json(q.questionIds)},snapshot=${snapshot?tx.json(snapshot):null},revision=revision+1,updated_at=now() WHERE slug=${q.slug}`;
  }else await tx`INSERT INTO quiz_catalog(slug,title,topic,difficulty,description,status,publish_at,duration_seconds,question_ids,snapshot) VALUES(${q.slug},${q.title},${q.topic},${q.difficulty},${q.description},${q.status},${date},${q.durationSeconds},${tx.json(q.questionIds)},${snapshot?tx.json(snapshot):null})`;
  return {slug:q.slug};
 });
}
const cachedPublicQuizzes=unstable_cache(async():Promise<PublicQuiz[]>=>{
 const rows=await database()<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug<>'quick-play' AND status='published' AND publish_at<=now() AND snapshot IS NOT NULL ORDER BY publish_at DESC,slug`;return uniqueQuizCards(rows.map(asQuiz));
},['quiz-catalog-v4'],{tags:['quiz:catalog'],revalidate:3600});
export async function publicQuizzes():Promise<PublicQuiz[]>{return cachedPublicQuizzes();}
export async function currentDaily(day=challengeDate()):Promise<Playable|null>{
 daySchema.parse(day);const sql=database();
 const [existing]=await sql<DailyRow[]>`SELECT day::text AS day,questions,duration_seconds,manual FROM quiz_daily WHERE day=${day}::date`;
 if(existing)return asDaily(existing);
 if(day!==challengeDate())return null;
 return sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(721301)`;
  const [already]=await tx<DailyRow[]>`SELECT day::text AS day,questions,duration_seconds,manual FROM quiz_daily WHERE day=${day}::date`;if(already)return asDaily(already);
  // Preserve the same question set for a challenge already played before migration.
  const [prior]=await tx<{questions:Question[];duration_seconds:number}[]>`SELECT questions,duration_seconds FROM quiz_attempts WHERE quiz_slug='daily' AND period=${day} ORDER BY created_at,id LIMIT 1`;
  const bank=prior?[]:await tx<BankRow[]>`SELECT * FROM quiz_bank WHERE active=true`;
  const recent=prior?[]:await tx<{id:string}[]>`SELECT DISTINCT q->>'id' AS id FROM quiz_daily CROSS JOIN LATERAL jsonb_array_elements(questions) AS q WHERE day<${day}::date AND day>=${day}::date-2`;
  const recentIds=new Set(recent.map(r=>r.id));const fresh=bank.filter(q=>!recentIds.has(q.id));
  const questions=prior?.questions||dailySelection((fresh.length>=10?fresh:bank).map(question),day);
  if(questions.length<5)return null;
  const [config]=await tx<{duration_seconds:number}[]>`SELECT duration_seconds FROM quiz_config WHERE slug='daily'`;
  const duration=prior?.duration_seconds??config?.duration_seconds??QUIZ_DURATION_SECONDS;
  const [row]=await tx<DailyRow[]>`INSERT INTO quiz_daily(day,questions,duration_seconds,manual) VALUES(${day}::date,${tx.json(questions)},${duration},false) RETURNING day::text AS day,questions,duration_seconds,manual`;
  return asDaily(row);
 });
}
// Rapid Fire uses the same server-timed attempt engine as every other ranked quiz.
// Persist a distinct question snapshot once. Rapid Fire's published timing follows the shared configuration.
async function rapidFire():Promise<Playable|null>{
 const sql=database();
 const playable=(r:CatalogRow):Playable=>{
  const quiz:PublicQuiz={...asQuiz(r),description:RAPID_FIRE.description,durationSeconds:RAPID_FIRE.durationSeconds};
  return {quiz,period:'all-time',durationSeconds:RAPID_FIRE.durationSeconds};
 };
 const [existing]=await sql<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug='quick-play' AND status='published' AND snapshot IS NOT NULL`;
 if(existing){
  // Update the saved catalog configuration once when the fixed Rapid Fire rules change.
  // This never modifies an attempt's original deadline, score or question snapshot.
  if(existing.duration_seconds!==RAPID_FIRE.durationSeconds||existing.description!==RAPID_FIRE.description){
   await sql`UPDATE quiz_catalog SET duration_seconds=${RAPID_FIRE.durationSeconds},description=${RAPID_FIRE.description},revision=revision+1,updated_at=now() WHERE slug='quick-play' AND status='published' AND (duration_seconds<>${RAPID_FIRE.durationSeconds} OR description<>${RAPID_FIRE.description})`;
  }
  return playable(existing);
 }
 return sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(721301)`;
  const [prior]=await tx<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug='quick-play' AND status='published' AND snapshot IS NOT NULL`;
  if(prior)return playable(prior);
  const bank=await tx<BankRow[]>`SELECT * FROM quiz_bank WHERE active=true`;
  const sets=await tx<{snapshot:Question[]}[]>`SELECT snapshot FROM quiz_catalog WHERE status<>'archived' AND snapshot IS NOT NULL`;
  const selected=rapidSelection(bank.map(question),sets.map(q=>q.snapshot));
  if(!selected.length)return null;
  const [row]=await tx<CatalogRow[]>`INSERT INTO quiz_catalog(slug,title,topic,difficulty,description,status,publish_at,duration_seconds,question_ids,snapshot)
    VALUES('quick-play',${RAPID_FIRE.title},${RAPID_FIRE.topic},'mixed',${RAPID_FIRE.description},'published',now(),${RAPID_FIRE.durationSeconds},${tx.json(selected.map(q=>q.id))},${tx.json(selected)})
    ON CONFLICT(slug) DO NOTHING RETURNING *`;
  return row?playable(row):null;
 });
}
export async function getPlayableQuiz(slug:string,now=new Date()):Promise<Playable|null>{
 if(slug==='daily')return currentDaily(challengeDate(now));
 if(slug==='quick-play')return rapidFire();
 const [row]=await database()<CatalogRow[]>`SELECT * FROM quiz_catalog WHERE slug=${slug} AND status='published' AND publish_at<=now() AND snapshot IS NOT NULL`;
 return row?{quiz:asQuiz(row),period:'all-time',durationSeconds:row.duration_seconds}:null;
}
// Public browsing must not wake Neon for every visit. The daily snapshot is locked
// for its IST date; quiz admin writes already invalidate the quiz:catalog tag.
// Keep authoritative getPlayableQuiz/currentDaily reads for start/score/admin paths.
const cachedDailyDetails=unstable_cache(async(day:string)=>{
 const playable=await currentDaily(day);
 return playable?quizDisplayDetails(playable):null;
},['quiz-public-daily-details-v1'],{tags:['quiz:catalog'],revalidate:86400});
const cachedRapidDetails=unstable_cache(async()=>{
 const playable=await rapidFire();
 return playable?quizDisplayDetails(playable):null;
},['quiz-public-rapid-details-v1'],{tags:['quiz:catalog'],revalidate:3600});
export const publicQuizDetails=cache(async(slug:string):Promise<PublicQuizDetails|null>=>{
 if(slug==='daily')return cachedDailyDetails(challengeDate());
 if(slug==='quick-play')return cachedRapidDetails();
 // Reuse the published catalog cache rather than querying arbitrary URL slugs.
 const quiz=(await publicQuizzes()).find(item=>item.slug===slug);
 return quiz?quizDisplayDetails({quiz,period:'all-time',durationSeconds:quiz.durationSeconds}):null;
});
export async function previewDaily(day:string){
 daySchema.parse(day);const sql=database();
 if(day===challengeDate()){const current=await currentDaily(day);if(current)return {day,questions:current.quiz.questions,durationSeconds:current.durationSeconds,locked:true};}
 const [row]=await sql<DailyRow[]>`SELECT day::text AS day,questions,duration_seconds,manual FROM quiz_daily WHERE day=${day}::date`;
 if(row)return {day,questions:row.questions,durationSeconds:row.duration_seconds,locked:day<=challengeDate(),manual:row.manual};
 if(day<challengeDate())throw new Error('Choose today or a future date to preview a challenge.');
 const bank=await sql<BankRow[]>`SELECT * FROM quiz_bank WHERE active=true`;
 const [config]=await sql<{duration_seconds:number}[]>`SELECT duration_seconds FROM quiz_config WHERE slug='daily'`;
 const recent=await sql<{id:string}[]>`SELECT DISTINCT q->>'id' AS id FROM quiz_daily CROSS JOIN LATERAL jsonb_array_elements(questions) AS q WHERE day<${day}::date AND day>=${day}::date-2`;const ids=new Set(recent.map(r=>r.id));const fresh=bank.filter(q=>!ids.has(q.id));return {day,questions:dailySelection((fresh.length>=10?fresh:bank).map(question),day),durationSeconds:config?.duration_seconds??QUIZ_DURATION_SECONDS,locked:false,manual:false};
}
export async function saveDaily(input:unknown){
 const data=dailySaveSchema.parse(input);const sql=database();
 return sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(721301)`;
  if(data.day<=challengeDate())throw new Error('Choose a future date. Today’s challenge is locked to protect fair rankings.');
  const questions=resolveSelection(await tx<BankRow[]>`SELECT * FROM quiz_bank WHERE id IN (SELECT jsonb_array_elements_text(${tx.json(data.questionIds)}::jsonb))`,data.questionIds);
  await tx`INSERT INTO quiz_daily(day,questions,duration_seconds,manual) VALUES(${data.day}::date,${tx.json(questions)},${data.durationSeconds},true) ON CONFLICT(day) DO UPDATE SET questions=excluded.questions,duration_seconds=excluded.duration_seconds,manual=true,updated_at=now()`;
  return {day:data.day};
 });
}
export async function listDailySchedules(){return database()< {day:string;count:number;duration_seconds:number;manual:boolean}[]>`SELECT day::text AS day,jsonb_array_length(questions)::int AS count,duration_seconds,manual FROM quiz_daily WHERE day>=${challengeDate()}::date ORDER BY day`}
export async function clearDaily(day:string){
 daySchema.parse(day);const sql=database();return sql.begin(async tx=>{await tx`SELECT pg_advisory_xact_lock(721301)`;if(day<=challengeDate())throw new Error('Choose a future date. Today’s challenge cannot be reset.');await tx`DELETE FROM quiz_daily WHERE day=${day}::date AND manual=true`;return {day}});
}
