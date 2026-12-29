import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {buildAttemptReview} from '../lib/quiz-admin-review';
import {RANKED_ATTEMPT_REVIEW_SQL,PRACTICE_ATTEMPT_REVIEW_SQL,MODERATE_QUIZ_RESULT_SQL} from '../lib/quiz-admin-report-sql';
const questions=Array.from({length:5},(_,i)=>({id:'test-'+i,prompt:'Example '+i,options:['A','B','C','D'],correct:i%4,explanation:'',source:''}));
test('review distinguishes zero, wrong, unanswered, unavailable and matches stored snapshot',()=>{
 const review=buildAttemptReview(questions,[0,3,null,3]);
 assert.deepEqual(review.questions.map(q=>[q.selected,q.correct,q.outcome]),[[0,0,'Correct'],[3,1,'Incorrect'],[null,2,'Unanswered'],[3,3,'Correct'],[null,0,'Unanswered']]);
 assert.deepEqual([review.correct,review.incorrect,review.unanswered,review.unavailable,review.verifiedScore],[2,1,2,0,2]);
 const legacy=buildAttemptReview(questions,null);assert.equal(legacy.answersAvailable,false);assert.equal(legacy.unavailable,5);assert.equal(legacy.verifiedScore,null);
 const malformed=buildAttemptReview(questions,[5]);assert.equal(malformed.questions[0].outcome,'Unavailable');assert.equal(malformed.verifiedScore,null);
});
test('read completed ranked and practice snapshots; private status is independent of moderation',async()=>{
 const db=new PGlite();
 try{
  for(const path of ['011_quiz_leaderboard','012_quiz_timing','013_quiz_catalog','014_quiz_practice','017_quiz_attempt_metadata'])await db.exec(await readFile(new URL('../db/'+path+'.sql',import.meta.url),'utf8'));
  const q=JSON.stringify(questions),a=JSON.stringify([0,3,2]);
  const add=async(email:string,hidden:boolean,done:boolean)=> (await db.query<{id:string}>(`INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions,answers,score,completed_at,hidden)
  VALUES ($1,'daily','2026-12-29','Test Player',$1,$2::jsonb,$3::jsonb,2,CASE WHEN $4 THEN now() ELSE NULL END,$5) RETURNING id`,[email,q,a,done,hidden])).rows[0].id;
  const publicId=await add('claimed@quiz-player.invalid',false,true);
  const privateId=await add('private@quiz-guest.invalid',true,true);
  const unfinishedId=await add('unfinished@quiz-player.invalid',false,false);
  const detail=async(id:string)=>(await db.query<{display_name:string;status:string;hidden:boolean;questions:unknown;answers:unknown;score:number}>(RANKED_ATTEMPT_REVIEW_SQL,[id])).rows[0];
  const before=await detail(publicId);assert.deepEqual([before.status,before.hidden,before.score],['Public',false,2]);
  assert.equal(buildAttemptReview(before.questions,before.answers).verifiedScore,2);
  assert.ok(!('token_hash' in before)&&!('email' in before)&&!('ip_address' in before));
  await db.query(MODERATE_QUIZ_RESULT_SQL,[true,publicId]);
  const hidden=await detail(publicId);assert.deepEqual([hidden.status,hidden.hidden],['Public',true]);
  const guest=await detail(privateId);assert.deepEqual([guest.status,guest.hidden,guest.display_name],['Private',true,'Anonymous']);
  assert.equal(await detail(unfinishedId),undefined);
  assert.equal((await db.query(MODERATE_QUIZ_RESULT_SQL,[false,privateId])).rows.length,0);
  for(const [token,result] of [['legacy',{score:2,elapsedMs:1000}],['new-practice',{score:2,elapsedMs:1000,answers:[0,3,2,null,null]}]] as const){
   await db.query("INSERT INTO quiz_practice_attempts(token_hash,questions,seconds_per_question,completed_at,result) VALUES($1,$2::jsonb,10,now(),$3::jsonb)",[token,q,JSON.stringify(result)]);
   const lookup=(await db.query<{id:string}>('SELECT md5($1) AS id',[token])).rows[0].id;
   const row=(await db.query<{status:string;hidden:boolean;questions:unknown;answers:unknown}>(PRACTICE_ATTEMPT_REVIEW_SQL,[lookup])).rows[0];
   assert.deepEqual([row.status,row.hidden],['Private',true]);
   const review=buildAttemptReview(row.questions,row.answers);
   assert.equal(review.verifiedScore,token==='legacy'?null:2);
   assert.equal(review.answersAvailable,token!=='legacy');
   assert.ok(!('token_hash' in row));
  }
 }finally{await db.close()}
});
